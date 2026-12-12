#pragma once
#include "dsp.hpp"
namespace flight {

enum Strike { Pluck, Felt, Mallet, Glass, Prism };

// A string struck at a different point on each attack, wooden and glass bars
// with non-integer modes, and a short pulse-like arcade voice. Units are seconds.
inline void strike(Strike type, double start, double midi, double amp, double hold, double pos,
                   Bus dest = Keys, bool backwards = false) {
    auto random = voiceSeed();
    struct Partial {
        double phase, step, gain, decay;
    };
    std::array<Partial, 21> h;
    int count = 0;
    const double pitch = note(midi + random.between(-.017, .017));
    const double touch = random.between(.85, 1.12);
    auto add = [&](double ratio, double gain, double tau, double phase) {
        if (pitch * ratio > 16200 || std::abs(gain) < .001)
            return;
        h[count++] = {phase, pitch * ratio / rate, gain, std::exp(-1. / (rate * tau * touch))};
    };
    const double pick = random.between(.165, .253);
    double attack = .0015, release = .15, noiseLevel = .088;
    if (type == Mallet) {
        add(1, .94, .211, 0);
        add(3.996, .255, .068, .04);
        add(9.68, .095, .029, .03);
        add(13.23, .074, .016, .4);
        add(1.993, .114, .044, .23);
        attack = .00065;
        release = .12;
        noiseLevel = .22;
    } else if (type == Glass) {
        const double ratios[] = {1, 1.0031, 1.998, 2.008, 2.986, 4.112, 5.32, 6.72, 8.04, 9.34};
        const double levels[] = {.72, .21, .31, .09, .14, .084, .036, .037, .024, .015};
        const double rings[] = {.75, .86, .58, .43, .28, .21, .154, .089, .061, .045};
        for (int j = 0; j < 10; j++)
            add(ratios[j], levels[j], rings[j], random.next() * .13);
        attack = .00135;
        release = .55;
        noiseLevel = .053;
    } else if (type == Felt) {
        const double harmonics[] = {.83, .46, .22, .208, .072, .09, .032, .039, .017, .021};
        const double tau = std::clamp(1.32 * std::pow(280. / pitch, .43), .63, 2.4);
        for (int j = 1; j <= 10; j++) {
            double stretch = j * std::sqrt(1. + .00016 * j * j);
            double a = harmonics[j - 1] * (.91 + .15 * random.next());
            double decay = tau / (1 + .28 * (j - 1));
            add(stretch * .99934, a * .67, decay, random.next() * .12);
            add(stretch * 1.00087, a * .39, decay * .91, random.next() * .18);
        }
        attack = .0038;
        release = .38;
        noiseLevel = .075;
    } else if (type == Pluck) {
        for (int k = 1; k <= 14; k++) {
            double a = std::sin(k * pick * twopi * .5) / std::sin(pick * twopi * .5);
            double tau = .377 / (1 + .36 * (k - 1));
            add(k * std::sqrt(1. + .000039 * k * k), a / std::pow(k, 1.32), tau, .01 * random.noise());
        }
        add(1.00165, .105, .49, .21);
        add(2.998, .059, .33, .19);
        attack = .00095;
        release = .135;
        noiseLevel = .162;
    } else {
        for (int k = 1; k <= 11; k++) {
            double a = std::sin(k * .335 * twopi * .5) / (k * 1.16);
            add(k * .99928, a, .49 / (1 + .275 * (k - 1)), .023 * random.next());
        }
        add(1.00228, .26, .51, .16);
        add(2.003, .13, .19, .13);
        add(.5, .085, .18, .24);
        attack = .0016;
        release = .18;
        noiseLevel = .084;
    }
    const double length = hold + release;
    Biquad click(Biquad::band, type == Felt ? 1950 : 3450, .71);
    Biquad body(Biquad::band, type == Glass ? 2750 : type == Felt ? 422 : 775, 2.15);
    double tap = 1., tapDecay = std::exp(-1. / (rate * (type == Felt ? .018 : .0064)));
    const double bend = (type == Glass ? .0003 : .004) * random.between(.8, 1.22);
    const Stereo gain = pan(pos) * amp;
    int index = at(backwards ? start + length : start);
    const int n = at(length);
    for (int i = 0; i < n; ++i, index += backwards ? -1 : 1) {
        double y = 0, t = i / double(rate);
        const double drift = 1. + bend * tap;
        for (int j = 0; j < count; j++) {
            auto &p = h[j];
            y += p.gain * sine(p.phase);
            p.phase += p.step * drift;
            p.gain *= p.decay;
        }
        double grit = random.noise();
        y += noiseLevel * tap * (click(grit) + 1.28 * body(grit));
        tap *= tapDecay;
        double env = rise(t, 0, attack) * fall(t, hold, length);
        if (index >= 0 && index < samples)
            audio[dest][index] += gain * (y * env);
    }
}

// Each desk of the section has separate bow pressure, intonation, vibrato and
// entrance timing. High strings bow later on the crescendos than the low voices.
enum Ensemble { Silk, Arco, Spiccato };
inline void section(Ensemble type, double start, double midi, double length, double amp, double position,
                    double swell = 0.) {
    const bool shortBow = type == Spiccato, pad = type == Silk;
    const double attack = shortBow ? .013 : pad ? .19 : .089;
    const double release = shortBow ? .108 : pad ? .72 : .263;
    const double dur = length + release;
    const int desks = shortBow ? 3 : 5;
    auto r = voiceSeed();
    for (int d = 0; d < desks; ++d) {
        const double pitch = note(midi + r.between(-.074, .074)) / rate;
        const double spread = (d - .5 * (desks - 1)) / (desks - 1);
        const auto level = pan(position + .87 * spread) * (.94 * amp / std::sqrt(desks));
        double p = r.next(), q = r.next(), v = r.next(), w = r.next(), air = 0;
        const double vibrato = r.between(4.52, 5.5) / rate, drift = r.between(.33, .9) / rate;
        const double width = pad ? .00095 : r.between(.0028, .0047);
        const double lag = r.between(-.006, shortBow ? .011 : .036);
        const double gloss = pole((pad ? 1690 : shortBow ? 5350 : 4060) * r.between(.85, 1.12));
        const auto &wave = pad ? warm : bow;
        LP filter, rosin;
        const double scrape = pole(2200);
        paint(Orchestra, start + lag, dur, [&](double t) {
            const double pressure = rise(t, 0, attack) * fall(t, length, dur);
            const double arco = shortBow ? std::exp(-8.2 * t)
                                         : (.84 + .12 * sine(w) + .085 * sine(w * 1.79)) *
                                               (1. - swell * fall(t, 0, length));
            const double vib = width * sine(v) * rise(t, .045, .28);
            const double offset = pitch * (1. + vib + .00148 * sine(w) - .003 * fall(t, 0, .039));
            p += offset;
            q += offset * 1.0013;
            v += vibrato;
            w += drift;
            const double sample = wave(p) + .25 * warm(q);
            air = rosin.high(.94 * air + .28 * r.noise(), scrape);
            const double grain = (shortBow ? .17 : .047) * (.46 + 1.8 * fall(t, 0, .081)) * air;
            const double tone = filter.low(sample + grain, gloss * (.62 + .32 * arco));
            return level * (pressure * arco * tone);
        });
    }
}

// Soprano synth, half reed and half bowed lead. Vibrato grows after the attack.
inline void sing(double start, double midi, double duration, double amp, double panPos,
                 double approach = 0., bool wide = false) {
    auto r = voiceSeed();
    double p = r.next(), q = r.next(), s = r.next(), vf = r.between(4.8, 5.5), vr = r.next();
    const double f = note(midi) / rate;
    const double release = std::min(.24, .08 + .31 * duration), len = duration + release;
    LP left, right;
    const auto core = pan(panPos), halo = pan(panPos - .43), edge = pan(panPos + .46);
    const double open = pole(wide ? 4600 : 3100);
    paint(Orchestra, start, len, [&](double t) {
        const double env = rise(t, 0, .012) * fall(t, duration, len);
        const double vibrato = .0049 * rise(t, .08, .36) * sine(vr + vf * t);
        const double portamento = approach * .057762 * fall(t, 0, .069);
        const double step = f * (1 + portamento + vibrato + .00073 * sine(t * 1.8));
        p += step;
        q += step * .99763;
        s += step * 1.0031;
        const double tone = .61 * reed(p) + .42 * sine(p) + .081 * sine(2 * p);
        const double taper = .91 + .05 * sine(t * 2.34) + .1 * fall(t, 0, .14);
        const double width = wide ? .375 : .23;
        const double fc = open * (.57 + .42 * fall(t, 0, .23) + .07 * sine(t * 2.9));
        const Stereo x = core * tone + halo * (width * shine(q)) + edge * (width * warm(s));
        return Stereo{float(left.low(x.l, fc)), float(right.low(x.r, fc))} * (amp * env * taper);
    });
}

inline void bass(double start, double midi, double length, double amp, double slide = 0.) {
    double phase = .025, env = 1;
    const double step = note(midi) / rate, tail = std::min(.054, length * .26);
    const double k = std::exp(-1. / (rate * .096));
    LP lp;
    const double body = pole(430), attack = pole(1750);
    auto r = voiceSeed();
    paint(Bass, start, length + tail, [&](double t) {
        const double envPitch = .014 * fall(t, 0, .035) + slide * .05776 * fall(t, 0, .058);
        phase += step * (1 + envPitch);
        const double sub = sine(phase);
        const double string = .58 * warm(phase) + (.14 + .095 * env) * sine(phase * 2. + .014) +
                              .063 * env * bow(phase * 2) + .065 * r.noise() * fall(t, 0, .009);
        const double level = rise(t, 0, .0031) * fall(t, length, length + tail) * (.76 + .24 * env);
        const double y = .67 * sub + .66 * sat(lp.low(string, body + attack * env) * 1.65);
        env *= k;
        const float x = float(y * amp * level * .70710678);
        return Stereo{x, x};
    });
}
} // namespace flight
