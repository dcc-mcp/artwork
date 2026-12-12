#pragma once
#include "rhythm.hpp"
namespace flight {
// A damped travelling-wave string. The averaging loss filter adds half a
// sample of delay. A fractional all-pass supplies the remaining tuning error.
inline void wire(double start, double pitch, double volume, double length, double pos, double mute) {
    auto rng = voiceSeed();
    const double f = note(pitch + rng.between(-.022, .022));
    const double period = rate / f;
    const int n = int(period - .5);
    const double fraction = period - .5 - n, coef = (1. - fraction) / (1. + fraction);
    const double location = rng.between(.128, .262);
    std::vector<double> line(n);
    double total = 0;
    LP pick;
    for (int i = 0; i < n; ++i) {
        double u = double(i) / n;
        double triangle = (u < location ? u / location : (1. - u) / (1. - location)) - .5;
        line[i] = triangle * 1.47 + pick.low(rng.noise(), .61) * (.26 + .21 * mute);
        total += line[i];
    }
    for (auto &x : line)
        x -= total / n;
    double prev = line.back(), prevIn = prev, prevOut = prev;
    int ptr = 0;
    const auto g = pan(pos) * volume;
    const double loss = std::exp(-1. / ((.49 - .401 * mute) * f));
    const double duration = length + .088;
    Biquad box(Biquad::band, 375, 1.8), bridge(Biquad::band, 1710, 1.4);
    Biquad high(Biquad::high, 152), warmth(Biquad::low, 6850 - 2440 * mute, .69);
    paint(Keys, start, duration, [&](double t) {
        const double x = line[ptr], in = .5 * (x + prev);
        const double y = coef * (in - prevOut) + prevIn;
        line[ptr] = y * loss;
        prev = x;
        prevOut = y;
        prevIn = in;
        if (++ptr == n)
            ptr = 0;
        const double snap = .27 * rng.noise() * fall(t, 0, .007);
        const double sound = warmth(high(x + .63 * box(x) + .6 * bridge(x + snap)));
        return g * (sound * rise(t, 0, .0012) * fall(t, length, duration));
    });
}

inline void strum(int b, double offset, double amp, double pos, bool up, double mute) {
    auto c = harmonyAt(b, offset);
    std::array<int, 3> notes = {c.v[1] + 12, c.v[2] + 12, c.v[3] + 12};
    for (auto &p : notes)
        if (p >= 74)
            p -= 12;
    std::sort(notes.begin(), notes.end());
    for (int i = 0; i < 3; i++) {
        const double t = timeOf(b, offset) + .011 * i + push(.003);
        wire(t, notes[up ? 2 - i : i], amp * human(.13), .33 - .25 * mute, pos + push(.066), mute);
    }
}

inline void stringsAndWires() {
    // A quiet answer at the left edge of the piano and a slightly later,
    // separately excited instrument on the right. No delayed mono duplicate.
    for (int b : {1,  2,  3,  4,  5,  6,  7,  8,  10, 11, 12, 13, 14,
                  16, 17, 18, 19, 21, 22, 23, 24, 25, 26, 28, 29, 30}) {
        const auto &v = harmony[b - 1].v;
        const double level = (b < 6 || b >= 28) ? .071 : b < 15 ? .068 : b < 20 ? .057 : .081;
        wire(timeOf(b) + .014, v[2], level, 1.02, -.54, .06);
        wire(timeOf(b) + .027, v[3], level * .92, .92, .51, .08);
        if (b == 30 || b == 29)
            continue;
        wire(timeOf(b, 1.46) + .018, v[1], level * .89, .44, .48, .22);
        if (b == 1 || b == 2 || b == 16 || b == 17 || b == 28) {
            wire(timeOf(b, 2.47), v[3], level * .84, .54, -.32, .14);
            wire(timeOf(b, 2.98), v[2], level * .91, .42, .48, .07);
        }
    }
    for (int b : {6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 19, 20, 21, 22, 23, 24, 25, 26, 27}) {
        double a = b < 10 ? .053 : b < 16 ? .073 : b < 21 ? .057 : .084;
        strum(b, .51, a, -.56, false, .66);
        if (b != 7 && b != 13)
            strum(b, 1.515, a * .91, .56, true, .27);
        if (b == 9 || b == 15 || b == 20 || b == 27)
            continue;
        strum(b, b % 2 ? 2.744 : 2.518, a, -.64, true, .16);
        if (b % 2 == 0)
            strum(b, 3.244, a * .72, .63, false, .82);
        strum(b, 3.515, a * .91, .57, true, .58);
    }
    // Inner voices breathe across the cuts. Quarter-note offsets are measured
    // from bar 10 for the first cantabile and from 21 for the high return.
    auto inner = [](int b, double amp, std::initializer_list<Note> ns, double side) {
        for (auto n : ns)
            section(Arco, timeOf(b, n.q) - .068 + push(.013), n.key, n.length * beat, amp * n.accent,
                    side + push(.079), .44);
    };
    inner(10, .089,
          {{0, 57, 2.2, .88},
           {2.25, 54, 1.5, .84},
           {3.85, 52, 2.5, 1},
           {6.5, 57, 1.25, .89},
           {8, 54, 1.77, 1},
           {10, 57, 1.42, .9},
           {11.5, 59, 3.1, 1},
           {14.6, 62, 1.27, .88},
           {16, 59, 1.65, .82},
           {18, 55, 1.45, .97},
           {20, 57, 2.9, .88}},
          .46);
    inner(21, .101,
          {{0, 69, 1.3, .84},
           {1.47, 74, 2.21, .88},
           {4, 73, 2.06, .92},
           {6, 69, 1.91, .93},
           {8, 71, 1.94, 1},
           {10.0, 66, 1.57, .93},
           {12, 67, 1.42, 1},
           {13.5, 71, 2.2, .88},
           {16, 67, 1.83, .83},
           {18, 64, 1.9, .78},
           {20, 66, 2.8, .91},
           {23, 69, 1.03, .77},
           {24, 71, 1.48, .93},
           {25.5, 69, 1.8, .91}},
          -.47);
    // Decisive up-bows at the edges of the sections.
    for (int b : {8, 9, 14, 15, 19, 20, 23, 24, 26, 27}) {
        for (int i = 0; i < 3; i++) {
            const double offset = .5 + i * .75;
            const auto h = harmonyAt(b, offset);
            const double a = (b == 19 ? .068 : .087) * (.8 + .13 * i);
            section(Spiccato, timeOf(b, offset) - .007, h.v[2], .098, a, -.45, .18);
            section(Spiccato, timeOf(b, offset) + .004, h.v[1], .113, a, .39, .14);
        }
    }
    section(Arco, 2.17, 62, 1.72, .089, -.47, .81);
    section(Arco, 2.36, 66, 1.44, .079, .47, .78);
    section(Arco, 54.16, 69, 2.23, .076, -.36, .34);
    section(Arco, 54.32, 66, 1.81, .063, .42, .31);
    section(Silk, 56.03, 74, 1.21, .047, -.46, .63);
    section(Silk, 57.94, 69, 1.44, .055, .36, .33);
    // The gold cell is hidden an octave down in the montage. The last stroke
    // of the logo leaves a pair of small, differently tuned glass resonances.
    for (int i = 0; i < 3; i++) {
        constexpr int cell[] = {57, 62, 66};
        wire(40.008 + i * .375, cell[i], .128, .35, (i - 1) * .52, .09);
    }
    strike(Glass, 55.516, 81, .047, .42, -.42, Air, true);
    strike(Glass, 56.511, 81, .047, .48, -.42, Air);
    strike(Glass, 56.888, 86, .042, .48, .36, Air);
    strike(Glass, 58.038, 81, .066, 1.1, -.48, Air);
    strike(Glass, 58.062, 90, .037, .94, .49, Air);
}

inline void metal(double start, double amp, double pos, double ring) {
    // Inharmonic flexural modes with different damping rates and stick positions.
    auto r = voiceSeed();
    const auto gain = pan(pos) * amp;
    const double modes[] = {1429, 2097, 2623, 3133, 3646, 4235,  4889,  5630,
                            6147, 6793, 7363, 8137, 9011, 10205, 11533, 13077};
    struct Mode {
        double phase, delta, level, decay;
    } h[16];
    for (int k = 0; k < 16; k++) {
        double life = ring * r.between(.48, 1.11) / (1. + .074 * k);
        h[k] = {r.next(), modes[k] * r.between(.997, 1.003) / rate, r.between(.04, .145),
                std::exp(-1. / (rate * life))};
    }
    Biquad rimTone(Biquad::band, 6400, .74), wash(Biquad::high, 6820);
    paint(Kit, start, ring * 4.1, [&](double t) {
        double x = 0;
        for (auto &m : h) {
            x += sine(m.phase) * m.level;
            m.phase += m.delta;
            m.level *= m.decay;
        }
        const double s = r.noise();
        x += .54 * rimTone(s) * std::exp(-t * 62) + .67 * wash(s) * std::exp(-t * 2.1 / ring);
        return gain * (x * rise(t, 0, .00066) * fall(t, 3 * ring, 4.1 * ring));
    });
}
inline void percussionDetails() {
    for (int b : {10, 12, 14, 21, 22, 23, 24, 25, 26}) {
        metal(timeOf(b), .113, -.46, .31);
        if (b == 10 || b == 26)
            continue;
        metal(timeOf(b, 1.51), .074, -.35, .196);
        metal(timeOf(b, 2.49), .085, -.52, .24);
    }
    for (int b : {6, 10, 12, 14, 21, 23, 25, 28}) {
        double amp = b == 6 ? .45 : b == 25 ? .64 : 1.;
        const auto when = timeOf(b);
        tom(when + .004, 86 * human(.05), .276 * amp, -.27);
        tom(when + .018, 115 * human(.07), .146 * amp, .44);
        tom(when + .032, 96 * human(.08), .183 * amp, .32);
        if (b != 28 && b != 6) {
            tom(when + .759, 144 * human(.07), .118 * amp, .34);
            tom(when + 1.256, 100 * human(.08), .132 * amp, -.23);
        }
    }
    for (int b : {7, 10, 12, 14, 18, 21, 23}) {
        hat(timeOf(b, 3.383), .065, .47, .009, true);
        hat(timeOf(b, 3.622), .054, .51, .011, true);
    }
}
} // namespace flight
