#pragma once
#include "composition.hpp"
namespace flight {
// Entries are sixteenth, note length in sixteenths, interval from the local
// bass part and accent. Leave the final sixteenth clear before long downbeats.
struct Low {
    double tick, len;
    int interval;
    double v;
};
inline void lowPhrase(int b, double amp, std::initializer_list<Low> notes) {
    for (const auto &n : notes) {
        const int key = harmonyAt(b, n.tick / 4.).root + n.interval;
        bass(timeOf(b, n.tick / 4.) + push(.0023), key, n.len * .125, amp * n.v * human(.033),
             n.interval == 12 ? -.77 : 0.);
    }
}
inline void lowEnd() {
    lowPhrase(1, .174, {{0, 8, 0, 1}});
    lowPhrase(2, .155, {{0, 7, 0, 1}, {11, 2, 12, .42}});
    lowPhrase(3, .256, {{0, 5, 0, .92}, {7, 1.6, 7, .57}, {10, 3, 0, .8}});
    lowPhrase(4, .258, {{0, 6, 0, 1}, {8, 2.4, 12, .71}, {11, 3, 0, .73}});
    lowPhrase(5, .279,
              {{0, 4.5, 0, .91}, {6, 1, 12, .73}, {8, 3, 0, .98}, {12, 1.6, 7, .74}, {14, 1, 0, .77}});
    lowPhrase(6, .331, {{0, 4, 0, 1}, {6, 1.5, 0, .8}, {9, 2, 12, .65}, {12, 2.6, 0, .92}});
    lowPhrase(
        7, .336,
        {{0, 2.6, 0, 1}, {4, 1.5, 7, .68}, {6, 3.8, 0, .95}, {11, 2.35, 12, .69}, {14, 1.4, 7, .68}});
    lowPhrase(8, .342, {{0, 5, 0, 1}, {6, 1.6, 12, .71}, {8, 3.6, 0, .95}, {13, 2, 7, .79}});
    lowPhrase(9, .326, {{0, 3.7, 0, .95}, {6, 1.4, 7, .67}, {8, 4, 0, 1}});
    lowPhrase(10, .351,
              {{0, 2.7, 0, 1},
               {3, 2.1, 0, .87},
               {6, 1.4, 7, .77},
               {8, 3, 0, .95},
               {12, 1.45, 12, .64},
               {14, 1.35, 0, .86}});
    lowPhrase(
        11, .338,
        {{0, 3.5, 0, 1}, {5, 1.3, 8, .65}, {7, 2.7, 0, .94}, {10, 1.6, 12, .69}, {13, 1.9, 0, .91}});
    lowPhrase(
        12, .34,
        {{0, 4.8, 0, 1}, {6, 1.2, 7, .91}, {8, 2.3, 0, 1}, {11, 1.25, 12, .69}, {14, 1.25, 7, .75}});
    lowPhrase(13, .365,
              {{0, 2.7, 0, 1}, {3, 2, 0, .87}, {6, 3.3, 12, .66}, {10, 1.3, 7, .79}, {12, 2.8, 0, .99}});
    lowPhrase(
        14, .369,
        {{0, 4.6, 0, 1}, {6, 1.55, 12, .69}, {8, 2.3, 0, 1}, {11, 2.4, 7, .74}, {14, 1.4, 12, .68}});
    lowPhrase(15, .336, {{0, 2.6, 0, 1}, {3, 2.35, 0, .85}, {6, 1.36, 7, .68}, {8, 3.15, 0, 1}});
    lowPhrase(16, .212, {{0, 7, 0, 1}});
    lowPhrase(17, .162, {{0, 5.5, 0, .93}});
    lowPhrase(18, .221, {{0, 4, 0, .98}, {10, 3, 12, .61}});
    lowPhrase(19, .242, {{0, 5, 0, .99}, {7, 2.6, 7, .72}, {12, 2, 12, .66}});
    lowPhrase(20, .30, {{0, 2.7, 0, 1}, {4, 2.5, 0, .94}, {8, 2, 0, .89}, {10.5, 1.5, 7, .75}});
    for (int b = 21; b <= 24; b++) {
        // A walking inversion under A/C#, then an octave-answer under G.
        const int high = b == 22 ? 7 : b == 24 ? 12 : 7;
        lowPhrase(b, .369,
                  {{0, 1.7, 0, 1},
                   {2, 1.53, 0, .89},
                   {4, 1.47, 0, .85},
                   {6, 1.7, high, .74},
                   {8, 2.42, 0, 1},
                   {11, 1.34, 12, .68},
                   {13, 2.15, 0, .89}});
    }
    lowPhrase(25, .36, {{0, 5, 0, 1}, {6, 1.45, 7, .72}, {9, 2, 12, .67}, {12, 2, 0, .84}});
    lowPhrase(26, .34, {{0, 6.25, 0, 1}, {7, 2.5, 12, .69}, {11, 2.15, 0, .96}, {14, 1.1, 7, .64}});
    lowPhrase(27, .34, {{0, 4.8, 0, 1}, {6, 1.32, 7, .8}, {8, 3.8, 0, .92}});
    lowPhrase(28, .306, {{0, 8, 0, 1}, {10, 2.3, 7, .49}});
    lowPhrase(29, .192, {{0, 5.1, 0, .88}, {8, 4.9, 0, .88}});
    lowPhrase(30, .262, {{0, 9.5, 0, 1}});
}

inline void kit() {
    auto grid = [](int b, double slot) { return timeOf(b, slot * .25); };
    auto beats = [&](int b, double power, std::initializer_list<double> pattern) {
        for (double x : pattern)
            kick(grid(b, x), power * (x == 0 ? 1. : (int(x) % 4 ? .80 : .905)) * human(.02));
    };
    // Soft knuckle and finger percussion foreshadow the backbeat.
    rim(.751, .079, .32);
    rim(1.517, .106, -.23);
    rim(2.754, .08, .24);
    for (int b = 3; b <= 5; b++) {
        beats(b, .62 + (b - 3) * .092, {0., 10.});
        for (double tick : {4., 12.}) {
            rim(grid(b, tick) + .004, .231, -.08);
            snare(grid(b, tick) + .01, .22 + .033 * (b - 3), .1, true);
        }
        for (int j = 0; j < 4; j++) {
            hat(grid(b, 2 + 4 * j) + push(), .091 * human(.19), .38, .022, true);
            if (j == 1 || j == 3)
                hat(grid(b, 3 + 4 * j) + .008, .055, -.39, .013);
        }
    }
    // Call and response between a dry clap and a skittering second kick.
    beats(6, .94, {0, 6, 10});
    beats(7, .94, {0, 3, 8, 11});
    beats(8, .95, {0, 6, 8, 14});
    beats(9, .94, {0, 4, 8});
    beats(10, 1., {0, 4, 7, 10, 14});
    beats(11, 1., {0, 3, 6, 8, 12});
    beats(12, 1., {0, 4, 6, 10, 12});
    beats(13, 1., {0, 4, 8, 11, 14});
    beats(14, 1., {0, 4, 6, 8, 12});
    beats(15, .98, {0, 4, 8, 10});
    for (int b = 6; b <= 15; b++) {
        const int stop = (b == 9 || b == 15) ? 12 : 16;
        for (int j = 0; j < stop; ++j) {
            const double t = grid(b, j) + ((j % 2) ? .009 : 0) + push(.003);
            if (j % 8 == 4)
                snare(t + .008, (b < 10 ? .685 : .778) * human(.04), push(.097));
            if (j % 4 == 2)
                hat(t, (b < 10 ? .153 : .19) * human(.08), .29, j == 14 ? .061 : .033);
            if (j % 4 == 0)
                hat(t - .003, .10 * human(.14), -.24, .019);
            if (j % 2 == 1 && (b >= 10 || (b + j) % 3 == 0))
                hat(t - .003, (j % 4 == 1 ? .069 : .082) * human(.17), -.46, .015, true);
        }
        if (b == 7 || b == 11 || b == 14)
            snare(grid(b, 7) + .01, .192, -.27, false);
        if (b == 6 || b == 8 || b == 10 || b == 13)
            rim(grid(b, 11) + .009, .14, .37);
        if (b == 12 || b == 14) {
            hat(grid(b, 15), .092, .41, .016);
            hat(grid(b, 15.5), .076, .45, .011);
        }
    }
    tom(17.495, 149, .415, -.32);
    tom(17.625, 111, .44, .14);
    tom(17.754, 82.4, .535, .34);
    snare(17.873, .342, -.1, false);
    snare(29.49, .526, -.19);
    tom(29.62, 144, .307, -.24);
    tom(29.74, 91, .41, .17);
    // Leave the first rig shot almost bare and restore rhythm one layer at a time.
    for (int b : {16, 17, 18, 19}) {
        rim(grid(b, 4) + .009, .125, -.32);
        rim(grid(b, 11) + .012, .095, .31);
        if (b >= 18) {
            beats(b, b == 18 ? .545 : .68, {0, 10});
            for (int j = 2; j < 16; j += 4)
                hat(grid(b, j), .125 * human(.14), .21, .032, true);
            snare(grid(b, 12) + .014, b == 18 ? .31 : .43, .1);
        }
    }
    beats(20, .79, {0, 4, 8});
    for (int j = 0; j < 10; j++) {
        const double tick = (j < 4 ? j * 2. : 8 + (j - 4) * 4. / 3.);
        snare(grid(20, tick) + push(.003), (.135 + .033 * j) * (j % 3 == 1 ? .68 : 1.),
              .24 * sine(j * .31), false);
    }
    tom(39.36, 164, .319, -.38);
    tom(39.53, 124, .385, .18);
    tom(39.705, 82.4, .487, .37);
    // Full-width 4/4 lift for the multi-application montage.
    for (int b = 21; b <= 24; b++) {
        beats(b, 1.065, {0, 4, 8, 12});
        for (int j = 0; j < 16; j++) {
            const double t = grid(b, j) + push(.003) + .008 * (j % 2);
            if (j % 8 == 4)
                snare(t + .008, .826 * human(.038), .03);
            if (j % 4 == 2)
                hat(t - .004, .202 * human(.07), .32, .054);
            if (j % 4 == 0)
                hat(t, .113, -.19, .018);
            if (j % 2 == 1)
                hat(t, .096 * human(.16), -.46, .021, true);
        }
        rim(grid(b, b % 2 ? 3 : 7) + .01, .151, .42);
        if (b == 22 || b == 24)
            snare(grid(b, 15) + .006, .236, -.18, false);
    }
    // Half-time weight and a final lift. Space before the end card is intentional.
    beats(25, .976, {0, 6, 10});
    beats(26, .983, {0, 3, 10, 13});
    beats(27, 1., {0, 4, 8});
    for (int b = 25; b <= 27; b++) {
        snare(grid(b, 8) + .009, .849, -.02);
        for (int j = 0; j < (b == 27 ? 6 : 8); j++)
            hat(grid(b, 2 * j), .139 * human(.14), j % 2 ? .28 : -.26, j % 2 ? .042 : .02, j % 2 == 0);
    }
    tom(52.747, 146.83, .32, -.47);
    tom(53.25, 110, .42, .29);
    tom(53.501, 73.416, .46, .06);
    kick(54, .898);
    rim(54.756, .115, .11);
    rim(55.495, .105, -.18);
}

inline void transitions() {
    // Reversed, tuned tails point at cuts without a generic cymbal on every edit.
    for (auto x : std::array<std::array<double, 3>, 5>{
             {{4, 71, .061}, {10, 66, .106}, {18, 74, .118}, {40, 78, .134}, {54, 74, .084}}})
        strike(Glass, x[0] - 1.047, x[1], x[2], .497, .34, Air, true);
    impact(.008, .199, 73.416);
    impact(4, .093, 61.735);
    rush(Air, 8.71, 1.39, .091, 520, 6180, 1, .89);
    cymbal(10, .124, 1.48);
    rush(Air, 16.12, 1.99, .119, 354, 6700, -1, .91);
    cymbal(16.86, .149, 1.115, true);
    impact(18, .166, 36.71);
    cymbal(18, .195, 2.77);
    cymbal(24, .107, 1.47);
    rush(Air, 29.4, 1.02, .084, 3480, 341, -1, .49);
    impact(30, .077, 61.735);
    rush(Air, 37.875, 2.16, .135, 310, 7070, 1, .918);
    cymbal(38.21, .176, 1.57, true);
    impact(40, .186, 36.71);
    cymbal(40, .209, 3.06);
    cymbal(44, .118, 1.72);
    rush(Air, 47.31, 1.04, .104, 906, 4170, -1, .642);
    impact(48, .152, 41.203);
    // A pitched orbit, 12 divisions over one 4/4 bar.
    int notes[] = {52, 59, 64, 67, 71, 74, 76, 79, 83, 79, 76, 71};
    for (int i = 0; i < 12; i++) {
        const double t = 48 + i / 6.;
        strike(Glass, t, notes[i], .073 + .033 * sine(i / 12. - .25), .172, .68 * sine(i / 12. - .25),
               Air);
    }
    rush(Air, 52.05, 1.803, .102, 745, 6400, 1, .837);
    cymbal(52.1, .157, 1.596, true);
    cymbal(54, .147, 2.29);
    impact(54, .183, 36.71);
    impact(58, .082, 73.416);

    // Optional, separate dry sound-design track. Every event is procedural.
    latch(.021, .239, 0., 1.36);
    rush(Foley, 3.665, .514, .113, 973, 4760, -1, .69);
    latch(4.01, .145, -.36, 1.1);
    latch(6.004, .112, .29, 1.36);
    latch(8.008, .16, .04, .81);
    for (double t : {10.254, 10.38, 10.74, 11.529})
        latch(t, .112, push(.22), performance.between(.77, 1.3));
    rush(Foley, 13.62, .664, .134, 320, 3630, 1, .66);
    latch(14.031, .193, .32, .93);
    rush(Foley, 17.54, .736, .133, 740, 3790, -1, .629);
    latch(18.012, .177, -.18, .73);
    for (double t : {20.5, 21.26, 23.014, 24.506, 26.377, 27.0})
        latch(t, .149, push(.43), performance.between(.68, 1.18));
    for (double t : {30.503, 31.747, 33.24, 35.511, 37.006})
        latch(t, .078, push(.29), performance.between(1., 1.53));
    rush(Foley, 39.602, .541, .137, 1190, 6500, 1, .694);
    for (int i = 0; i < 3; i++)
        rush(Foley, 41.77 + i * 2, .368, .107, 1000, 5660, i % 2 ? 1 : -1, .582);
    rush(Foley, 47.983, 1.961, .116, 503, 2390, 1, .6);
    rush(Foley, 49.925, 1.975, .099, 2850, 480, -1, .35);
    latch(52.012, .166, 0., .9);
    rush(Foley, 53.574, .631, .124, 344, 3970, 1, .613);
    latch(54.012, .17, 0., 1.26);
    latch(58.006, .074, 0., 1.49);
}
} // namespace flight
