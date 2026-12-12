// DCC Buddy • Keyframe Flight. Build with C++17. All sources are synthesized at 48 kHz.
#include "detail.hpp"

namespace flight {
void space(Track &track, double width, double reflect) {
    // True stereo early reflections. Side gain is confined to the upper field,
    // so bass stays centred and the soft double remains useful in a mono fold.
    const int ld = at(.0141), rd = at(.0217), far = at(.0329);
    Track early(far);
    Biquad lowCutL(Biquad::high, 385), lowCutR(Biquad::high, 385);
    Biquad shadeL(Biquad::low, 4890), shadeR(Biquad::low, 4890), sideCut(Biquad::high, 180);
    for (int i = 0; i < samples; i++) {
        auto &x = track[i];
        const auto l = early[(i + far - ld) % far], r = early[(i + far - rd) % far], y = early[i % far];
        early[i % far] = x;
        double a = x.l + reflect * shadeL(lowCutL(l.r + .46 * y.l - .29 * r.l));
        double b = x.r + reflect * shadeR(lowCutR(r.l + .37 * y.r - .31 * l.r));
        const double side = .5 * (width - 1) * sideCut(a - b);
        x = {float(a + side), float(b - side)};
    }
}
void produce() {
    prepare();
    topLine();
    harmonicBed();
    lowEnd();
    kit();
    transitions();
    stringsAndWires();
    percussionDetails();
    auto &k = audio[Keys], &o = audio[Orchestra], &b = audio[Bass], &d = audio[Kit], &a = audio[Air],
         &f = audio[Foley];
    // Carve the low-mid pocket before the effects return. No sampled room or IR.
    eq(k, {Biquad::high, 109});
    eq(k, {Biquad::peak, 377, .81, -1.25});
    eq(k, {Biquad::peak, 2710, .94, .35});
    delay(k, .154);
    room(k, .243, 1.54, .018, 1.03, 6800);
    space(k, 1.52, .157);
    eq(o, {Biquad::high, 126});
    eq(o, {Biquad::peak, 307, 1., -1.58});
    eq(o, {Biquad::peak, 1960, .86, -1.33});
    eq(o, {Biquad::low, 10000});
    delay(o, .068);
    room(o, .269, 1.87, .021, 1.27, 5600);
    space(o, 1.53, .138);
    eq(b, {Biquad::high, 28, .681});
    eq(b, {Biquad::peak, 147, .69, -1.47});
    eq(d, {Biquad::high, 30});
    eq(d, {Biquad::peak, 410, .98, -1.65});
    eq(d, {Biquad::peak, 2350, 1.2, .23});
    room(d, .14, .68, .008, .47, 6800);
    space(d, 1.28, .086);
    eq(a, {Biquad::high, 31});
    eq(a, {Biquad::peak, 3100, .83, -.94});
    room(a, .271, 2.12, .012, 1.29, 7400);
    space(a, 1.38, .143);
    eq(f, {Biquad::high, 149});
    room(f, .118, .58, .008, .54, 6200);
    std::array<float, Count> fader = {db(-2.45f), db(.5f), db(-.12f), db(-3.9f), db(-2.35f), db(-1.4f)};
    std::array<float, Count> depth = {.12f, .18f, .46f, 0.f, .135f, 0.f};
    for (int i = 0; i < samples; i++) {
        const double t = i / double(rate);
        double cut = 1. - .28 * rise(t, 17.71, 17.89) * fall(t, 17.958, 18.) -
                     .36 * rise(t, 29.73, 29.94) * fall(t, 29.98, 30.04) -
                     .45 * rise(t, 39.69, 39.85) * fall(t, 39.962, 40.) -
                     .61 * rise(t, 53.60, 53.81) * fall(t, 53.958, 54.);
        const double open = rise(t, 0, .007) * fall(t, 58.54, 59.8);
        // Do not penalise the isolated statement at either end for its smaller instrumentation.
        double foreground = 1. + .045 * fall(t, 2.9, 4.) + .09 * rise(t, 54.9, 56.1);
        for (int bus = 0; bus < Count; bus++) {
            auto &x = audio[bus][i];
            const double trim = bus == Foley ? 1. : cut * foreground * (1 - depth[bus] * duck[i]);
            x = x * (trim * fader[bus] * open);
            const double drive = bus == Kit ? .99 : bus == Bass ? 1.41 : .6;
            x.l = float(sat(drive * x.l) / drive);
            x.r = float(sat(drive * x.r) / drive);
        }
    }
    std::ofstream raw("premix.f32", std::ios::binary);
    for (const auto &s : audio)
        raw.write(reinterpret_cast<const char *>(s.data()), samples * sizeof(Stereo));
    if (!raw)
        throw std::runtime_error("could not write working mix");
}

// Fixed-size little-endian PCM24. Round stems first, sum the integers for a bit-exact null.
struct Writer {
    std::ofstream file;
    uint64_t frames = 0;
    Random dith;
    explicit Writer(const std::string &name) : file(name + ".wav", std::ios::binary), dith(voiceSeed()) {
        if (!file)
            throw std::runtime_error("cannot write " + name);
        file.write("RIFF", 4);
        bytes(36 + samples * 6, 4);
        file.write("WAVEfmt ", 8);
        bytes(16, 4);
        bytes(1, 2);
        bytes(2, 2);
        bytes(rate, 4);
        bytes(rate * 6, 4);
        bytes(6, 2);
        bytes(24, 2);
        file.write("data", 4);
        bytes(samples * 6, 4);
    }
    void bytes(uint32_t n, int length) {
        for (int k = 0; k < length; k++)
            file.put(char((n >> (8 * k)) & 255));
    }
    int32_t encode(double x) {
        if (std::abs(x) < 1e-14)
            return 0;
        return int32_t(std::llround(x * 8388608. + dith.next() - dith.next()));
    }
    void write(int32_t l, int32_t r) {
        if (l < -8388608 || l > 8388607 || r < -8388608 || r > 8388607)
            throw std::runtime_error("full scale exceeded");
        bytes(l, 3);
        bytes(r, 3);
        frames++;
    }
    void check() {
        file.flush();
        if (!file || frames != samples)
            throw std::runtime_error("short audio write");
    }
};

void master(double gainDb, double ceilingDb, bool stems) {
    std::ifstream raw("premix.f32", std::ios::binary);
    for (auto &s : audio) {
        s.resize(samples);
        raw.read(reinterpret_cast<char *>(s.data()), samples * sizeof(Stereo));
    }
    if (!raw)
        throw std::runtime_error("run synthesis before mastering");
    Track sum(samples);
    std::vector<double> gains(samples);
    const double gain = db(float(gainDb)), limit = db(float(ceilingDb));
    const double ea = pole(9.2), er = pole(1.14);
    double rms = 0, compression = 0;
    for (int i = 0; i < samples; i++) {
        Stereo x;
        for (int j = 0; j < Foley; j++)
            x += audio[j][i];
        double energy = .5 * (x.l * x.l + x.r * x.r);
        rms += (energy - rms) * (energy > rms ? ea : er);
        // 1.55:1 soft knee glue, 17 ms detector and a musical release.
        const double over = 10 * std::log10(rms + 1.e-12) + 17.6;
        const double desired = .35484 * (over <= -3 ? 0.
                                         : over > 3 ? over
                                                    : (over + 3) * (over + 3) / 12.);
        compression += (desired - compression) * (desired > compression ? .0022 : .00023);
        const double t = i / double(rate);
        const double shape =
            -.76 * fall(t, 9.85, 10.2) - 2.45 * rise(t, 29.79, 30.) * fall(t, 35.75, 38.) +
            .71 * rise(t, 39.76, 40.) * fall(t, 47.71, 48.2) - .62 * rise(t, 55.46, 56.55);
        gains[i] = gain * db(float(shape - compression));
        sum[i] = x * gains[i];
    }
    // Stereo-linked peak control, with a 4 ms preview and an 86 ms release.
    // Also check the optional foley combination, but keep its gain independent.
    std::vector<double> attenuation(samples, 1.);
    double env = 1;
    for (int i = 0; i < samples; i++) {
        const auto &x = sum[i];
        double peak = std::max(x.peak(), (x + audio[Foley][i] * gain).peak());
        double target = std::min(1., limit / (peak + 1.e-12));
        env = std::min(target, env + (1 - env) / (rate * .086));
        attenuation[i] = env;
    }
    double floor = 1., reduction = 0;
    for (int i = samples - 2; i >= 0; i--) {
        attenuation[i] = std::min(attenuation[i], attenuation[i + 1] + 1. / (rate * .004));
        floor = std::min(floor, attenuation[i]);
        reduction += -20. * std::log10(attenuation[i]);
    }
    Writer master("DCC-Buddy-60s");
    // Driving an asymmetric bass waveform can generate a small DC component.
    // Remove it after all nonlinear and time-varying stages, per print bus.
    std::array<LP, Count> dcL{}, dcR{};
    const double cutoff = pole(4.5);
    auto finalSample = [&](int bus, Stereo x, int i) {
        const double trim = fall(double(i) / rate, 59.74, 59.8);
        return Stereo{float(trim * dcL[bus].high(x.l, cutoff)), float(trim * dcR[bus].high(x.r, cutoff))};
    };
    std::vector<Writer> part;
    part.reserve(Count);
    if (stems)
        for (auto name : names)
            part.emplace_back(name);
    for (int i = 0; i < samples; ++i) {
        const double g = gains[i] * attenuation[i];
        int32_t left = 0, right = 0;
        if (stems) {
            for (int bus = 0; bus < Count; bus++) {
                auto x = finalSample(bus, audio[bus][i] * (bus == Foley ? gain * attenuation[i] : g), i);
                if (!std::isfinite(x.l) || !std::isfinite(x.r))
                    throw std::runtime_error("nonfinite audio");
                const int32_t l = part[bus].encode(x.l), r = part[bus].encode(x.r);
                part[bus].write(l, r);
                if (bus != Foley) {
                    left += l;
                    right += r;
                }
            }
        } else {
            auto x = finalSample(0, sum[i] * attenuation[i], i);
            left = master.encode(x.l);
            right = master.encode(x.r);
        }
        master.write(left, right);
    }
    master.check();
    for (auto &w : part)
        w.check();
    std::cout << std::fixed << std::setprecision(3) << "Gain " << gainDb << " dB, peak control max "
              << -20 * std::log10(floor) << " dB, average " << reduction / samples << " dB\n";
}
} // namespace flight

int main(int argc, char **argv) try {
    if (argc == 2 && std::string(argv[1]) == "synth")
        flight::produce();
    else if (argc == 4 && (std::string(argv[1]) == "print" || std::string(argv[1]) == "meter"))
        flight::master(std::stod(argv[2]), std::stod(argv[3]), std::string(argv[1]) == "print");
    else
        throw std::runtime_error(
            "score synth | score meter gain_db ceiling_db | score print gain_db ceiling_db");
    return 0;
} catch (const std::exception &error) {
    std::cerr << error.what() << "\n";
    return 1;
}
