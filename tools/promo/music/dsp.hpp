#pragma once
// Keyframe Flight · DCC Buddy. Offline stereo synthesis, no sample playback.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <deque>
#include <fstream>
#include <functional>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <stdexcept>
#include <string>
#include <vector>

namespace flight {
constexpr int rate = 48000, samples = 60 * rate, bpm = 120;
constexpr double beat = 60.0 / bpm, bar = 4 * beat;
constexpr double twopi = 6.28318530717958647692;
inline int at(double seconds) {
    return int(std::llround(seconds * rate));
}
inline double note(double midi) {
    return 440.0 * std::exp2((midi - 69.0) / 12);
}
inline float db(float d) {
    return std::pow(10.f, d / 20.f);
}
inline double unit(double x) {
    return std::clamp(x, 0., 1.);
}
inline double ease(double x) {
    x = unit(x);
    return x * x * (3. - 2. * x);
}
inline double rise(double t, double a, double b) {
    return ease((t - a) / (b - a));
}
inline double fall(double t, double a, double b) {
    return 1. - rise(t, a, b);
}
inline float pole(double hz) {
    return float(1. - std::exp(-twopi * hz / rate));
}
inline double sat(double x) {
    return x / std::sqrt(1. + x * x);
}

struct Random {
    uint32_t state;
    uint32_t bits() {
        auto s = state;
        s ^= s << 13;
        s ^= s >> 17;
        s ^= s << 5;
        return state = s;
    }
    double next() { return double(bits() >> 8) / 16777216.; }
    double noise() { return 2. * next() - 1.; }
    double between(double lo, double hi) { return lo + (hi - lo) * next(); }
};

struct Table {
    static constexpr int n = 16384;
    float samples[n + 1]{};
    void fill(const std::function<double(int)> &amplitude, int partials) {
        double sum = 0;
        for (int k = 1; k <= partials; k++) {
            const double a = amplitude(k);
            sum += a * a;
            for (int i = 0; i < n; i++)
                samples[i] += float(a * std::sin(twopi * k * i / n));
        }
        for (auto &s : samples)
            s *= float(1 / std::sqrt(sum));
        samples[n] = samples[0];
    }
    double operator()(double cycles) const {
        const double index = n * (cycles - std::floor(cycles));
        const auto i = int(index);
        return samples[i] + (samples[i + 1] - samples[i]) * (index - i);
    }
};
inline Table sine, warm, bow, reed, shine;
inline void tables() {
    sine.fill([](int) { return 1.; }, 1);
    warm.fill([](int k) { return (k % 2 ? 1. : .6) * std::exp(-k * .18) / std::pow(k, 1.16); }, 14);
    // Body resonances of a small bowed section, plus a quiet odd-harmonic core.
    bow.fill(
        [](int k) { return (1. + .28 * std::cos(1.8 * k)) * std::exp(-k * .065) / std::pow(k, .86); },
        22);
    reed.fill([](int k) { return std::sin(k * .335 * twopi) * std::exp(-k * .115) / std::pow(k, 1.03); },
              14);
    shine.fill([](int k) { return (k % 2 ? 1. : .37) * std::exp(-.14 * k) / std::pow(k, .94); }, 12);
}

struct LP {
    double z = 0;
    double low(double x, double a) {
        z += a * (x - z);
        return z;
    }
    double high(double x, double a) { return x - low(x, a); }
};
struct Biquad {
    double b0, b1, b2, a1, a2, z1 = 0, z2 = 0;
    enum Type { high, low, band, peak };
    Biquad(Type type, double freq, double q = .7071, double gain = 0) {
        const double x = twopi * freq / rate, c = std::cos(x), al = std::sin(x) / (2. * q);
        const double a = std::pow(10., gain / 40.);
        double a0 = 1. + al;
        a1 = -2 * c;
        a2 = 1 - al;
        if (type == high) {
            b0 = b2 = (1 + c) * .5;
            b1 = -1 - c;
        } else if (type == low) {
            b0 = b2 = (1 - c) * .5;
            b1 = 1 - c;
        } else if (type == band) {
            b0 = al;
            b1 = 0;
            b2 = -al;
        } else {
            b0 = 1 + al * a;
            b1 = a1;
            b2 = 1 - al * a;
            a0 = 1 + al / a;
            a2 = 1 - al / a;
        }
        b0 /= a0;
        b1 /= a0;
        b2 /= a0;
        a1 /= a0;
        a2 /= a0;
    }
    double operator()(double x) {
        double y = b0 * x + z1;
        z1 = b1 * x - a1 * y + z2;
        z2 = b2 * x - a2 * y;
        return y;
    }
};
struct Stereo {
    float l = 0, r = 0;
    Stereo operator*(double g) const { return {float(l * g), float(r * g)}; }
    Stereo operator+(Stereo x) const { return {l + x.l, r + x.r}; }
    Stereo &operator+=(Stereo x) {
        l += x.l;
        r += x.r;
        return *this;
    }
    float peak() const { return std::max(std::abs(l), std::abs(r)); }
};
inline Stereo pan(double position) {
    const double a = (std::clamp(position, -1., 1.) + 1.) * twopi / 8.;
    return {float(std::cos(a)), float(std::sin(a))};
}
enum Bus { Keys, Orchestra, Bass, Kit, Air, Foley, Count };
inline constexpr const char *names[Count] = {
    "01-Keys-and-hook", "02-Strings-and-synths", "03-Bass",
    "04-Drums",         "05-Swells-and-chimes",  "DCC-Buddy-Foley-60s"};
using Track = std::vector<Stereo>;
inline std::array<Track, Count> audio;
inline std::vector<float> duck(samples, 0.f);
inline Random performance{0x253AC493};
inline uint32_t seeds = 0x48763924;
inline Random voiceSeed() {
    return {seeds += 0x9e3779b9u};
}
inline void prepare() {
    tables();
    for (auto &track : audio)
        track.resize(samples);
}
template <class Generator> void paint(Bus bus, double start, double length, Generator gen) {
    const int first = at(start), end = std::min(samples, first + at(length));
    for (int i = first; i < end; ++i) {
        const auto x = gen((i - first) / double(rate));
        if (i >= 0)
            audio[bus][i] += x;
    }
}
inline void eq(Track &track, Biquad left) {
    auto right = left;
    for (auto &x : track) {
        x.l = float(left(x.l));
        x.r = float(right(x.r));
    }
}
inline void delay(Track &track, double send) {
    // Crossed eighth and dotted-eighth reflections, band-limited in the feedback path.
    const int dl = at(.375), dr = at(.25);
    Track line(dl);
    LP lowL, lowR, hpL, hpR;
    const auto hf = pole(4500), lf = pole(390);
    for (int i = 0; i < samples; ++i) {
        const double l = lowL.low(hpL.high(line[i % dl].l, lf), hf);
        const double r = lowR.low(hpR.high(line[i % dr].r, lf), hf);
        const auto x = track[i];
        line[i % dl].l = float(.62 * x.r + .38 * x.l + .26 * r);
        line[i % dr].r = float(.72 * x.l + .28 * x.r + .23 * l);
        track[i].l += float(l * send);
        track[i].r += float(r * send);
    }
}
inline void room(Track &track, double send, double time, double pre, double size, double cutoff) {
    // An eight-line Householder feedback network. Every stem owns its wet return,
    // so muted instruments leave no ghost in the other stems.
    struct Tap {
        std::vector<float> data;
        int ptr = 0;
        float feedback = 0, z = 0;
    };
    Tap tap[8];
    const int primes[] = {1259, 1499, 1663, 1907, 2131, 2423, 2753, 3167};
    for (int j = 0; j < 8; j++) {
        int n = int(primes[j] * size) | 1;
        tap[j].data.resize(n);
        tap[j].feedback = std::pow(.001f, float(n / (rate * time)));
    }
    const int p = at(pre);
    Track early(p + 1);
    const float damping = pole(cutoff), hp = pole(230);
    LP hl, hr;
    for (int i = 0; i < samples; i++) {
        auto input = early[(i + 1) % (p + 1)];
        early[i % (p + 1)] = track[i];
        float a = float(hl.high(input.l, hp)), b = float(hr.high(input.r, hp));
        const float drive[8] = {a, b, -b, -a, a, -a, b, -b};
        float z[8], sum = 0;
        for (int j = 0; j < 8; j++) {
            auto &d = tap[j];
            z[j] = d.z += damping * (d.data[d.ptr] - d.z);
            sum += z[j];
        }
        sum *= .25f;
        for (int j = 0; j < 8; j++) {
            auto &d = tap[j];
            d.data[d.ptr] = drive[j] + d.feedback * (sum - z[j]);
            if (++d.ptr == int(d.data.size()))
                d.ptr = 0;
        }
        track[i].l += float(send * .42 * (z[0] + z[1] - z[2] + z[4] - z[6]));
        track[i].r += float(send * .42 * (z[3] + z[5] + z[6] - z[7] - z[1]));
    }
}
} // namespace flight
