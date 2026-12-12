#pragma once
#include "voices.hpp"
#include "percussion.hpp"

namespace flight {
// One-based bars, zero-based quarter-note offsets. End of bar 30 = 60 seconds.
constexpr double timeOf(int b, double q = 0.) {
    return (b - 1) * bar + q * beat;
}
struct Chord {
    int root;             // bass voice, MIDI pitch (A4 = 69)
    std::array<int, 5> v; // five written parts, low to high
};
constexpr Chord D{38, {50, 57, 62, 66, 76}}, G{31, {43, 55, 59, 62, 69}}, Bm{35, {47, 54, 57, 62, 73}},
    DF{30, {42, 57, 62, 66, 69}}, Em{28, {40, 52, 59, 67, 74}}, As{33, {45, 52, 57, 62, 64}},
    A{33, {45, 52, 57, 61, 64}}, AC{37, {49, 52, 57, 64, 69}}, FA{33, {45, 54, 61, 64, 69}},
    GD{38, {50, 55, 59, 62, 69}}, D6{38, {50, 57, 64, 66, 71}};
constexpr Chord harmony[30] = {D,  G,  Bm, G,  DF, Bm, G,  DF, As, D,  AC, Bm, G, Em, As,
                               Bm, FA, G,  Em, As, D,  AC, Bm, G,  Em, DF, G,  D, GD, D6};
inline Chord harmonyAt(int b, double off) {
    if ((b == 5 || b == 9 || b == 15 || b == 20 || b == 27 || b == 29) && off >= 2.)
        return A;
    return harmony[b - 1];
}
inline bool split(int b) {
    return harmonyAt(b, 0).v != harmonyAt(b, 2).v;
}
inline double push(double span = .005) {
    return span * performance.noise();
}
inline double human(double scale = .067) {
    return 1. + performance.noise() * scale;
}

// Motifs are written as independent phrases, with no looped measures or backing audio.
struct Note {
    double q;
    int key;
    double length, accent;
};
inline void play(int b, Strike voice, double volume, double pos, std::initializer_list<Note> notes) {
    int j = 0;
    for (auto n : notes) {
        const double wander = .057 * sine(.234 * j);
        strike(voice, timeOf(b, n.q) + push(.002), n.key, volume * n.accent * human(.034),
               n.length * beat, pos + wander);
        j++;
    }
}
inline void lyric(int b, double volume, std::initializer_list<Note> notes, bool peak = false) {
    int prev = 0;
    for (auto n : notes) {
        const double t = timeOf(b, n.q) + push(.003);
        const double approach =
            prev && std::abs(prev - n.key) <= 4 ? std::clamp((prev - n.key) * .45, -1.25, 1.2) : -.24;
        sing(t, n.key, n.length * beat, n.accent * volume, -.035, approach, peak);
        if (n.length >= .72) {
            strike(Pluck, t + .009, n.key, n.accent * volume * .44, .236, .215);
            if (peak)
                section(Arco, t - .012, n.key - 12, n.length * beat, n.accent * volume * .41, -.27, .28);
        }
        prev = n.key;
    }
}
inline void signature(double start, double level, bool logo) {
    // The keyframe cell: rising fourth, major third, a two-step return.
    // Tine and plucked octave share the attack, leaving different lengths of air.
    const double offset[] = {0, .375, .75, 1.125, 1.5};
    const int pitch[] = {69, 74, 78, 76, 74};
    const double gain[] = {.91, .88, 1., .66, .86};
    const double panPos[] = {-.12, .08, .16, -.05, 0};
    for (int j = 0; j < 5; j++) {
        const double t = start + offset[j], v = level * gain[j], p = panPos[j];
        strike(Glass, t, pitch[j], v * (logo ? .98 : .74), j == 4 ? 1.5 : .54, p, Air);
        strike(Pluck, t + .0017, pitch[j] - 12, v * (logo ? .73 : .89), j == 4 ? 1.29 : .28, -p);
        strike(Prism, t + .008, pitch[j], v * .53, j == 4 ? 1. : .22, -p * .46);
        if (j == 2 || j == 4)
            strike(Glass, t + .015, pitch[j] + 12, v * (logo ? .231 : .114), .73, .39, Air);
    }
    if (logo) {
        strike(Glass, start + 1.505, 69, level * .37, 1.25, -.35, Air);
        strike(Felt, start + 1.502, 62, level * .71, 1.43, .18);
        strike(Felt, start + 1.512, 66, level * .56, 1.48, -.23);
    }
}
inline void topLine() {
    signature(.019, .269, false);
    play(2, Pluck, .221, -.16,
         {{.0, 71, .49, .96},
          {.75, 69, .35, .8},
          {1.25, 66, .35, .63},
          {1.75, 62, .82, .94},
          {3.25, 66, .28, .66},
          {3.50, 69, .35, .81}});
    // Three character responses: precise, sweeping, then a two-part wood knock.
    play(3, Prism, .216, -.14,
         {{0, 71, .68, 1},
          {.75, 74, .33, .93},
          {1.5, 78, .61, 1},
          {2.5, 76, .28, .63},
          {2.75, 74, .46, .79},
          {3.5, 69, .39, .82}});
    play(4, Pluck, .269, .17,
         {{0, 71, .60, 1},
          {.75, 74, .32, .77},
          {1.25, 76, .82, .89},
          {2.25, 74, .35, .94},
          {2.75, 71, .45, .82},
          {3.5, 69, .54, .8}});
    play(5, Mallet, .276, -.08,
         {{0, 66, .38, 1},
          {.5, 69, .35, .85},
          {1, 74, .61, .95},
          {2, 73, .39, .96},
          {2.5, 76, .27, .75},
          {2.75, 73, .29, .61},
          {3.25, 69, .44, .83}});
    // The keyboard response turns the rising fourth into an offbeat turn.
    play(6, Prism, .228, -.08,
         {{0, 71, .93, 1.04},
          {1.5, 66, .43, .83},
          {2.25, 69, .32, .9},
          {2.75, 71, .31, .62},
          {3.25, 74, .49, .96}});
    play(7, Prism, .208, .07,
         {{0, 76, .42, 1}, {.75, 74, .75, .95}, {2, 71, .64, .89}, {3.25, 69, .32, .72}});
    play(8, Pluck, .255, -.11,
         {{0, 69, .6, .89},
          {.75, 74, .47, .92},
          {1.5, 78, .77, 1},
          {2.75, 76, .43, .85},
          {3.5, 74, .33, .68}});
    play(9, Glass, .187, .16,
         {{0, 76, .75, 1}, {1.25, 73, .35, .7}, {2, 69, .35, .84}, {2.5, 64, .42, .71}});
    // The first broad melodic statement starts before the Maya downbeat.
    lyric(9, .165,
          {{3.52, 69, .35, .66},
           {4, 74, 1.33, 1},
           {5.5, 78, .61, 1.02},
           {6.25, 76, .4, .85},
           {6.75, 74, .89, .91},
           {8, 73, 1.51, 1},
           {9.75, 69, .61, .82},
           {10.5, 64, .75, .76},
           {11.5, 66, .38, .68}});
    lyric(12, .168,
          {{0, 71, 1.36, .98},
           {1.5, 74, .63, .95},
           {2.25, 78, 1.35, 1.03},
           {3.75, 76, .74, .82},
           {4.75, 74, .48, 1},
           {5.5, 71, 1.12, .91},
           {7, 69, .62, .74}});
    lyric(14, .158,
          {{0, 67, .81, .83},
           {1, 71, .63, .93},
           {1.75, 74, .73, 1},
           {2.5, 76, 1.38, 1.04},
           {4, 74, .52, .81},
           {4.75, 73, 1.11, .94},
           {6, 69, .72, .81}});
    // Unaccompanied answer over the rig controls. The gaps are part of the cue.
    play(16, Felt, .23, -.08, {{.12, 66, 1.14, .99}, {1.5, 71, 1.37, 1.04}, {3.25, 74, .57, .83}});
    play(17, Felt, .207, .085, {{0, 73, 1.44, 1}, {2, 69, .75, .82}, {3, 64, .82, .72}});
    play(18, Pluck, .215, -.08,
         {{.0, 67, .73, 1}, {1, 71, .69, .85}, {1.75, 74, 1.21, 1.05}, {3.25, 76, .49, .69}});
    play(19, Mallet, .193, .08,
         {{0, 71, .8, 1},
          {.75, 67, .5, .82},
          {1.5, 64, .35, .76},
          {2.75, 67, .39, .78},
          {3.5, 71, .51, .88}});
    play(20, Pluck, .205, -.07,
         {{0, 74, .87, .96}, {1, 76, .44, .79}, {1.75, 73, .95, .92}, {3.25, 69, .36, .78}});
    // Higher return, octave shadow and more space at the top of the phrase.
    lyric(21, .186,
          {{0, 78, 1.27, 1},
           {1.5, 81, .74, .94},
           {2.25, 83, .74, .84},
           {3, 81, .84, .93},
           {4, 76, 1.56, 1.04},
           {5.75, 73, .43, .83},
           {6.25, 74, .54, .89},
           {7, 76, .81, .9}},
          true);
    lyric(23, .186,
          {{0, 78, 1.9, 1.04},
           {2.25, 74, .56, .86},
           {3, 71, .78, .87},
           {4, 74, .59, .94},
           {4.75, 76, .57, .91},
           {5.5, 79, 1.05, 1},
           {6.75, 78, .37, .85},
           {7.25, 76, .7, .78}},
          true);
    lyric(25, .164,
          {{0, 76, 1.78, .99},
           {2, 71, .67, .83},
           {2.75, 74, 1.25, .88},
           {4, 69, .91, .89},
           {5, 74, .60, .89},
           {5.75, 78, 1.61, 1.03},
           {7.75, 79, .81, .84},
           {8.75, 78, .43, .87},
           {9.5, 76, .87, .92},
           {10.5, 73, .92, .78}},
          true);
    lyric(28, .162, {{0, 74, 1.89, 1}, {2.25, 69, .97, .78}});
    signature(56.5, .265, true);
}

inline void harmonicBed() {
    for (int b = 1; b <= 30; b++) {
        const bool build = b >= 10 && b <= 15, front = b < 6, peak = b >= 21 && b <= 27,
                   quiet = b >= 16 && b <= 20;
        const double lift = peak ? 1.16 : build ? 1. : quiet ? .59 : front ? .64 : .80;
        const int parts = split(b) ? 2 : 1;
        for (int part = 0; part < parts; part++) {
            const Chord h = harmonyAt(b, part * 2);
            const double start = timeOf(b, part * 2);
            const double len = bar / parts;
            // Position the piano and string parts as a seated ensemble.
            const double spot[] = {.02, .20, -.34, -.14, .39};
            const double piano = b == 1    ? .148
                                 : b == 2  ? .125
                                 : b == 30 ? .152
                                 : quiet   ? .107
                                 : peak    ? .073
                                           : .085;
            for (int k = 0; k < 5; ++k) {
                const int key = h.v[k];
                if (k < 4 || b == 1 || quiet || b >= 28)
                    strike(Felt, start + .003 + .009 * k + push(.002), key,
                           piano *
                               (k == 0   ? 1.02
                                : k == 4 ? .48
                                         : .89) *
                               human(),
                           len * .78, spot[k]);
                if (k < 4 && b != 29) {
                    const double pad = quiet ? .044 : front ? .059 : b >= 28 ? .079 : .063;
                    section(Silk, start - .025 + push(.009), key + (k == 0 && key < 46 ? 12 : 0),
                            len - .075, pad * human(), spot[k], .25);
                }
                if ((b >= 7 && b <= 15) || (b >= 19 && b <= 28)) {
                    const double power = b == 7    ? .44
                                         : b == 8  ? .62
                                         : b == 9  ? .88
                                         : b == 19 ? .55
                                         : b == 20 ? .86
                                                   : lift;
                    if (k == 0 || k == 2 || k == 3 || k == 4) {
                        const double trim = k == 4 ? .61 : k == 0 ? .94 : .83;
                        int n = key;
                        if (k == 4 && n > 72)
                            n -= 12;
                        const bool swell = b == 9 || b == 15 || b == 20 || b == 27;
                        section(Arco, start - .035 + push(.013), n, len - (swell ? .19 : .13),
                                .096 * power * trim * human(), spot[k], swell ? .72 : .31);
                    }
                }
            }
        }
        if (b == 30)
            continue;
        // A syncopated harp figure, voiced against the top line. Time is in sixteenths.
        static const int pitches[4][8] = {{1, 2, 3, 2, 4, 3, 1, 3},
                                          {2, 3, 4, 3, 1, 2, 3, 4},
                                          {3, 2, 1, 2, 3, 4, 2, 3},
                                          {1, 3, 2, 4, 3, 1, 2, 3}};
        static const int ticks[4][8] = {{0, 2, 4, 6, 8, 10, 12, 15},
                                        {0, 3, 5, 6, 8, 10, 13, 14},
                                        {0, 2, 3, 6, 8, 11, 12, 14},
                                        {0, 2, 5, 7, 8, 10, 12, 14}};
        const int pattern = (b * 3 + b / 4) % 4;
        for (int j = 0; j < 8; j++) {
            const int tick = ticks[pattern][j];
            if ((front && (j % 3 != 1)) || (quiet && (j != 1 && j != 4 && j != 6)) || b == 29 ||
                ((b == 9 || b == 15 || b == 20 || b == 27 || b == 28) && tick >= 12))
                continue;
            const auto h = harmonyAt(b, tick * .25);
            int key = h.v[pitches[pattern][j]];
            if (key < 54)
                key += 12;
            if (key > 71 && j % 2 == 0)
                key -= 12;
            double gain = .087 * lift * (j % 3 == 0 ? 1.12 : .87) * human(.11);
            double t = timeOf(b, tick * .25) + push(.007);
            strike((j == 3 || j == 6) ? Mallet : Pluck, t, key, gain, .135,
                   (j % 2 == 0 ? -.39 : .41) + push(.09));
        }
        // Spiccato on the open eighths, divided left and right and accented 3+3+2.
        if (build || (b >= 21 && b <= 26) || b == 20) {
            for (int j = 0; j < 8; ++j) {
                if ((b == 15 || b == 20) && j > 5)
                    continue;
                if ((b == 11 || b == 25) && j % 3 == 2)
                    continue;
                const bool accented = j == 0 || j == 3 || j == 6;
                auto h = harmonyAt(b, j * .5);
                const int n = h.v[j % 3 == 1 ? 1 : 0] + (j % 2 == 1 ? 12 : 0);
                const double energy = .121 * lift * (accented ? 1. : .69) * human();
                section(Spiccato, timeOf(b, j * .5) - .013 + push(.006), n, .113, energy,
                        j % 2 ? -.27 : .12);
                if (accented)
                    section(Spiccato, timeOf(b, j * .5) + push(.003), h.v[3], .105, energy * .57, .31);
            }
        }
    }
}
} // namespace flight
