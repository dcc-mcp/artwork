#pragma once
#include "dsp.hpp"
namespace flight {
// Synthetic hybrid kit. No oscillators are allowed to run indefinitely on release.
inline double glide(double time, double freq, double excess, double tau) {
    return freq * time + excess * tau * (1 - std::exp(-time / tau));
}
inline void kick(double start, double strength) {
    auto r = voiceSeed();
    const double pitch = r.between(48.2, 49.9);
    Biquad beater(Biquad::band, 3430, .87);
    const int from = at(start);
    paint(Kit, start, .406, [&](double t) {
        const double ph = glide(t, pitch, 97, .027) + glide(t, 0, 124, .0045);
        const double fundamental = sine(ph + .021);
        const double ring = .20 * sine(ph * 2.025 + .017) * std::exp(-29 * t);
        const double thump = std::exp(-8.9 * t) * fall(t, .27, .405);
        const double cork = (.18 * sine(820 * t) + .35 * beater(r.noise())) * std::exp(-t * 238);
        const double tone = 1.12 * sat((fundamental + .085 * sine(3 * ph) + ring) * 1.6 * thump);
        const float x = float((tone + cork) * strength * .68 * rise(t, 0, .0007));
        return Stereo{x, x};
    });
    for (int i = std::max(0, from - at(.005)); i < std::min(samples, from + at(.259)); ++i) {
        const double t = (i - from) / double(rate);
        const float depth = float(strength * rise(t, -.005, .003) * fall(t, .026, .258));
        duck[i] = std::max(duck[i], depth);
    }
}
inline void snare(double start, double strength, double pos, bool clap = true) {
    auto r = voiceSeed();
    const double f = r.between(178., 197.);
    Biquad bottom(Biquad::band, 2440, .94), wire(Biquad::band, 6200, .68);
    Biquad shell(Biquad::band, 828, 1.9);
    const auto location = pan(pos) * strength;
    paint(Kit, start, .36, [&](double t) {
        const double white = r.noise();
        const double p = glide(t, f, 82, .010);
        const double body = .52 * sine(p + .045) * std::exp(-t * 21) +
                            .26 * sine(p * 1.768) * std::exp(-t * 36) +
                            .12 * sine(p * 2.358) * std::exp(-t * 52);
        const double crack = 1.02 * bottom(white) * std::exp(-t * 19) +
                             .59 * wire(white) * std::exp(-t * 15) +
                             .91 * shell(white) * std::exp(-t * 44);
        const double level = rise(t, 0, .00046) * fall(t, .25, .359);
        return location * (level * sat(1.34 * (body + crack)) * .87);
    });
    if (!clap)
        return;
    for (int j = 0; j < 4; ++j) {
        const double delay = (.009 * j - .004) + r.between(-.002, .002);
        const double panJ = (j % 2 == 0 ? -.49 : .42) + r.noise() * .14;
        const auto gain = pan(panJ) * (.252 * strength);
        Biquad bp(Biquad::band, r.between(1070, 1710), .72);
        LP high;
        const double knee = pole(930);
        const double tau = j == 3 ? .061 : .0065;
        paint(Kit, start + delay, tau * 5, [&](double t) {
            const double x = high.high(bp(r.noise()), knee);
            return gain * (std::exp(-t / tau) * rise(t, 0, .00047) * x * 1.86);
        });
    }
}
inline void tom(double start, double hz, double strength, double pos) {
    const auto gain = pan(pos) * strength;
    auto r = voiceSeed();
    Biquad shell(Biquad::band, hz * 3.6, 1.52), stick(Biquad::band, 2100, .72);
    paint(Kit, start, .75, [&](double t) {
        const double p = glide(t, hz, hz * .29, .041), w = r.noise();
        double head = .72 * sine(p) + .255 * sine(1.523 * p + .14) + .175 * sine(2.16 * p);
        const double x = head * std::exp(-t * 8.8) + .54 * shell(w) * std::exp(-31 * t) +
                         .49 * stick(w) * std::exp(-90 * t);
        return gain * (rise(t, 0, .00057) * sat(x * 1.18) * fall(t, .54, .745));
    });
}
inline void rim(double start, double strength, double pos, Bus bus = Kit) {
    const auto gain = pan(pos) * strength;
    auto r = voiceSeed();
    const double pitch = r.between(749, 849);
    Biquad air(Biquad::band, 1780, .72);
    paint(bus, start, .127, [&](double t) {
        const double p = glide(t, pitch, 142, .0028);
        const double y = .44 * sine(p) * std::exp(-79 * t) + .62 * sine(p * 1.484) * std::exp(-119 * t) +
                         .36 * sine(p * .52) * std::exp(-68 * t) +
                         1.41 * air(r.noise()) * std::exp(-212 * t);
        return gain * (rise(t, 0, .0003) * y);
    });
}
inline void hat(double start, double strength, double pos, double decay, bool shaker = false) {
    const auto gain = pan(pos) * strength;
    auto r = voiceSeed();
    const double freq = r.between(5560, 6280);
    Biquad h1(Biquad::high, shaker ? 3810 : 6310, .71), h2(Biquad::low, 14500, .76),
        tick(Biquad::band, shaker ? 6010 : 8850, 2.2);
    const double attack = shaker ? r.between(.005, .012) : .00064;
    const double duration = 6 * decay + attack;
    paint(Kit, start, duration, [&](double t) {
        const double p = t * freq;
        const double metal =
            .15 * sine(p) + .164 * sine(p * 1.391) + .122 * sine(p * 1.782) + .127 * sine(p * 2.218);
        const double sand = r.noise() * (shaker ? 1. + .52 * sine(t * 173.) : 1.);
        const double sound = h2(h1(sand + (shaker ? 0. : metal))) + .43 * tick(sand);
        const double x = rise(t, 0, attack) * std::exp(-std::max(0., t - attack) / decay);
        return gain * (sound * x * fall(t, .84 * duration, duration));
    });
}
inline void cymbal(double start, double strength, double len, bool reverse = false) {
    auto r = voiceSeed();
    for (int j = 0; j < 2; j++) {
        Biquad hp(Biquad::high, 2920, .73), lp(Biquad::low, 14700, .71);
        Biquad one(Biquad::band, r.between(4200, 5310), 3.1),
            two(Biquad::band, r.between(8000, 10000), 3.6);
        const auto gain = pan(j ? .67 : -.69) * strength;
        paint(Air, start, len, [&](double t) {
            double u = (reverse ? len - t : t) / len;
            double level = rise(u, 0, .004) * fall(u, .63, 1.) * std::exp(-u * 3.85);
            const double w = r.noise();
            return gain * ((lp(hp(w)) + .38 * one(w) + .34 * two(w)) * level);
        });
    }
}
// Air movement, filtered noise and a low membrane give the transitions weight.
inline void rush(Bus bus, double start, double dur, double amp, double from, double to,
                 double direction = 1., double focus = .8) {
    auto r = voiceSeed();
    double low = 0, band = 0;
    LP damp;
    paint(bus, start, dur, [&](double t) {
        const double u = t / dur;
        const double e = rise(u, 0, focus) * fall(u, focus, 1.);
        const double f = from + (to - from) * ease(u);
        const double k = 2 * sine(f / (2 * rate));
        const double white = r.noise();
        low += k * band;
        const double high = white - low - .74 * band;
        band += k * high;
        const double air = .05 * damp.high(white, .56) + band;
        const double p = .66 * direction * (ease(u) * 2. - 1.);
        const double a = (p + 1) * .125;
        return Stereo{float(sine(a + .25)), float(sine(a))} * (air * amp * e);
    });
}
inline void impact(double start, double amp, double freq) {
    auto r = voiceSeed();
    Biquad resonance(Biquad::band, 142, 1.72);
    paint(Air, start, 1.91, [&](double t) {
        const double p = glide(t, freq, 58, .058);
        const double boom = (sine(p) + .23 * sine(p * 2.005)) * std::exp(-t * 3.49);
        const double roomTone = resonance(r.noise()) * std::exp(-t * 4.1);
        const float x = float((boom + 1.36 * roomTone) * amp * rise(t, 0, .003) * fall(t, 1.28, 1.9));
        return Stereo{x, x};
    });
}
// A spring-actuated latch. Deliberately separate from the rhythmic rim voice.
inline void latch(double start, double amp, double pos, double size) {
    auto r = voiceSeed();
    for (int j = 0; j < 2; j++) {
        const auto gain = pan(pos) * (amp * (j == 0 ? 1. : .56));
        const double f = (j == 0 ? 1290 : 854) * size;
        Biquad cap(Biquad::band, 3100 * size, 1.35), caseNoise(Biquad::band, 523 * size, 1.65);
        paint(Foley, start + (j == 0 ? 0. : .029 / size), .108, [&](double t) {
            const double p = f * t, w = r.noise();
            const double x = (sine(p) * .36 + sine(p * 1.75) * .17 + cap(w) * 1.52) * std::exp(-t * 252) +
                             (.41 * sine(p * .321) + .98 * caseNoise(w)) * std::exp(-t * 86);
            return gain * (x * rise(t, 0, .00018));
        });
    }
}
} // namespace flight
