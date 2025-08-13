export type Sample = {
  ts: number;
  co2: number;
  pm25: number;
  voc: number;
  temperature?: number;
  humidity?: number;
};

const KEY = 'aq-history-v2';
const MAX_SAMPLES_PER_SERIES = 2000;

type StoreShape = {
  index: string[];
  series: Record<string, Sample[]>;
};

function readStore(): StoreShape {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { index: [], series: {} };
    const parsed = JSON.parse(raw) as StoreShape;
    return { index: parsed.index || [], series: parsed.series || {} };
  } catch {
    return { index: [], series: {} };
  }
}

function writeStore(store: StoreShape) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch (e) {
    try {
      const pruned: StoreShape = {
        index: [...store.index],
        series: Object.fromEntries(
          Object.entries(store.series).map(([k, arr]) => [k, (arr || []).slice(-(Math.floor(MAX_SAMPLES_PER_SERIES / 2)))])
        ),
      };
      localStorage.setItem(KEY, JSON.stringify(pruned));
    } catch {
      try {
        const prunedHard: StoreShape = {
          index: [...store.index],
          series: Object.fromEntries(
            Object.entries(store.series).map(([k, arr]) => [k, (arr || []).slice(-200)])
          ),
        };
        localStorage.setItem(KEY, JSON.stringify(prunedHard));
      } catch {
        // As a last resort, skip writing to avoid crashing the app
      }
    }
  }
}

function clampDays(series: Sample[], days: number) {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return series.filter(s => s.ts >= cutoff);
}

export const historyStore = {
  initIfMissing(schoolId: string, baseline: { co2: number; pm25: number; voc: number; temperature?: number; humidity?: number }) {
    const store = readStore();
    const ensureIndex = () => {
      if (!store.index.includes(schoolId)) store.index.push(schoolId);
    };
    const isPreloaded = /^school/i.test(schoolId);
    const existing = store.series[schoolId];

    const generateSeeded = (): Sample[] => {
      const now = Date.now();
      const seeded: Sample[] = [];

      const dayMs = 24 * 60 * 60 * 1000;
      const hourMs = 60 * 60 * 1000;

      // Smooth weekly drift (±4%)
      const weeklyDrift = (t: number) => 1 + 0.04 * Math.sin((2 * Math.PI * t) / (7 * dayMs));

      // Exponential moving noise per signal
      let nCo2 = 0, nPm = 0, nVoc = 0;
      const alpha = 0.25; // smoothing factor

      // Helper schedules
      const co2Schedule = (hour: number, weekend: boolean) => {
        if (weekend) {
          if (hour < 8) return 0.8;
          if (hour < 12) return 0.9;
          if (hour < 18) return 0.95;
          return 0.8;
        }
        if (hour < 6) return 0.8;             // overnight
        if (hour < 9) return 0.8 + (hour - 6) * 0.15; // morning ramp 0.8 -> 1.25
        if (hour < 12) return 1.28;           // morning classes
        if (hour < 14) return 1.05;           // lunch/ventilation dip
        if (hour < 17) return 1.22;           // afternoon classes
        if (hour < 20) return 1.0 - (hour - 17) * 0.15; // after-school decay
        return 0.7;                            // night
      };

      const pmSchedule = (hour: number, weekend: boolean) => {
        if (weekend) {
          return 0.9 + 0.05 * Math.sin((hour / 24) * 2 * Math.PI);
        }
        if (hour < 6) return 0.9;
        if (hour < 9) return 1.05;
        if (hour < 12) return 1.12;
        if (hour < 14) return 0.95;
        if (hour < 17) return 1.1;
        if (hour < 20) return 1.0;
        return 0.92;
      };

      const vocSchedule = (hour: number, weekend: boolean) => {
        if (weekend) return 0.96 + 0.04 * Math.sin(((hour + 3) / 24) * 2 * Math.PI);
        if (hour < 6) return 0.95;
        if (hour < 9) return 1.0;
        if (hour < 12) return 1.06;
        if (hour < 14) return 1.02;
        if (hour < 17) return 1.05;
        if (hour < 20) return 0.98;
        return 0.94;
      };

      // Days 30 -> 8 (one sample per day at midday) with smooth drift
      let co2Prev = baseline.co2;
      let pmPrev = baseline.pm25;
      let vocPrev = baseline.voc;
      for (let d = 30; d >= 8; d--) {
        const t = new Date(now - d * dayMs);
        t.setHours(12, 0, 0, 0);
        const drift = weeklyDrift(t.getTime());
        const targetCo2 = baseline.co2 * drift * (0.97 + 0.06 * Math.random());
        const targetPm = Math.max(1, baseline.pm25 * drift * (0.92 + 0.16 * Math.random()));
        const targetVoc = Math.max(30, baseline.voc * drift * (0.96 + 0.08 * Math.random()));
        co2Prev = co2Prev * 0.6 + targetCo2 * 0.4;
        pmPrev = pmPrev * 0.6 + targetPm * 0.4;
        vocPrev = vocPrev * 0.6 + targetVoc * 0.4;
        const temperature =
          baseline.temperature !== undefined
            ? baseline.temperature + (Math.random() - 0.5) * 1.2
            : undefined;
        const humidity =
          baseline.humidity !== undefined
            ? Math.min(100, Math.max(0, baseline.humidity + (Math.random() - 0.5) * 4))
            : undefined;
        seeded.push({ ts: t.getTime(), co2: Math.max(350, co2Prev), pm25: Math.max(1, pmPrev), voc: Math.max(30, vocPrev), temperature, humidity });
      }

      // Last 7 days hourly with schedule + EMA noise + occasional spikes
      let co2SpikeHours = 0;
      let pmSpikeHours = 0;
      for (let i = 7 * 24 - 1; i >= 0; i--) {
        const t = new Date(now - i * hourMs);
        const hour = t.getHours();
        const day = t.getDay(); // 0 Sun ... 6 Sat
        const weekend = day === 0 || day === 6;
        const drift = weeklyDrift(t.getTime());

        // CO2
        const baseCo2 = baseline.co2 * drift * co2Schedule(hour, weekend);
        if (!weekend && hour >= 9 && hour <= 16 && co2SpikeHours === 0 && Math.random() < 0.03) {
          co2SpikeHours = 1 + Math.floor(Math.random() * 2); // 1-2h small spike
        }
        const co2SpikeFactor = co2SpikeHours > 0 ? 1.15 : 1.0;
        if (co2SpikeHours > 0) co2SpikeHours--;
        nCo2 = (1 - alpha) * nCo2 + alpha * (Math.random() - 0.5); // -0.5..0.5 smoothed
        let co2 = baseCo2 * co2SpikeFactor + baseline.co2 * nCo2 * 0.05;
        co2 = Math.max(350, co2);

        // PM2.5
        const basePm = baseline.pm25 * drift * pmSchedule(hour, weekend);
        if (!weekend && hour >= 8 && hour <= 17 && pmSpikeHours === 0 && Math.random() < 0.06) {
          pmSpikeHours = 1; // brief event
        }
        const pmSpikeFactor = pmSpikeHours > 0 ? 1.3 : 1.0;
        if (pmSpikeHours > 0) pmSpikeHours--;
        nPm = (1 - alpha) * nPm + alpha * (Math.random() - 0.5);
        let pm25 = basePm * pmSpikeFactor + baseline.pm25 * nPm * 0.1;
        pm25 = Math.max(1, pm25);

        // VOC
        const baseVoc = baseline.voc * drift * vocSchedule(hour, weekend);
        nVoc = (1 - alpha) * nVoc + alpha * (Math.random() - 0.5);
        let voc = baseVoc + baseline.voc * nVoc * 0.05;
        voc = Math.max(30, voc);

        const temperature =
          baseline.temperature !== undefined
            ? baseline.temperature + Math.sin((hour / 24) * 2 * Math.PI) * 1.0 + (Math.random() - 0.5) * 0.6
            : undefined;
        const humidity =
          baseline.humidity !== undefined
            ? Math.min(
                100,
                Math.max(
                  0,
                  baseline.humidity + Math.cos((hour / 24) * 2 * Math.PI) * 2 + (Math.random() - 0.5) * 3,
                ),
              )
            : undefined;

        seeded.push({ ts: t.getTime(), co2, pm25, voc, temperature, humidity });
      }

      // Anchor the last point to baseline to avoid visible jump
      if (seeded.length) {
        seeded[seeded.length - 1] = {
          ...seeded[seeded.length - 1],
          ts: now,
          co2: baseline.co2,
          pm25: baseline.pm25,
          voc: baseline.voc,
          temperature: baseline.temperature,
          humidity: baseline.humidity,
        };
      }

      return seeded;
    };

    const isFlatSeries = (list: Sample[]) => {
      if (!list || !list.length) return true;
      const len = list.length;
      const co2Vals = list.map((s) => s.co2);
      const pmVals = list.map((s) => s.pm25);
      const vocVals = list.map((s) => s.voc);
      const min = (arr: number[]) => Math.min(...arr);
      const max = (arr: number[]) => Math.max(...arr);
      const flat = max(co2Vals) - min(co2Vals) < 5 && max(pmVals) - min(pmVals) < 1 && max(vocVals) - min(vocVals) < 2;
      const short = len <= 26; // likely the old 24h seed
      return flat && short;
    };

    if (!existing) {
      const seeded = generateSeeded();
      store.series[schoolId] = seeded;
      ensureIndex();
      writeStore(store);
      return;
    }

    ensureIndex();

    if (isPreloaded && isFlatSeries(existing)) {
      store.series[schoolId] = generateSeeded();
      writeStore(store);
      return;
    }

    if (isPreloaded) {
      let updated = [...existing];
      const now = Date.now();
      const start30 = now - 30 * 24 * 60 * 60 * 1000;
      const earliest = updated.reduce((min, s) => Math.min(min, s.ts), Number.POSITIVE_INFINITY);

      if (!Number.isFinite(earliest)) {
        // No data somehow: seed fully
        store.series[schoolId] = generateSeeded();
        writeStore(store);
        return;
      }

      if (earliest > start30 + 1000) {
        // Need backfill
        const tEarliest = new Date(earliest);
        const hour = tEarliest.getHours();
        const minute = tEarliest.getMinutes();
        const daysMissing = Math.ceil((earliest - start30) / (24 * 60 * 60 * 1000));
        const backfilled: Sample[] = [];
        for (let d = daysMissing; d >= 1; d--) {
          const t = new Date(earliest - d * 24 * 60 * 60 * 1000);
          t.setHours(hour, minute, 0, 0);
          const co2 = Math.max(350, baseline.co2 * (0.95 + 0.1 * Math.random()));
          const pm25 = Math.max(1, baseline.pm25 * (0.85 + 0.3 * Math.random()));
          const voc = Math.max(30, baseline.voc * (0.9 + 0.2 * Math.random()));
          const temperature =
            baseline.temperature !== undefined
              ? baseline.temperature + (Math.random() * 2 - 1) * 1.2
              : undefined;
          const humidity =
            baseline.humidity !== undefined
              ? Math.min(100, Math.max(0, baseline.humidity + (Math.random() * 2 - 1) * 3))
              : undefined;
          backfilled.push({ ts: t.getTime(), co2, pm25, voc, temperature, humidity });
        }
        updated = [...backfilled, ...updated];
        store.series[schoolId] = updated;
        writeStore(store);
        return;
      }

      // already has coverage; nothing to do
      return;
    }

    // Non-preloaded: just ensure index persistence
    if (!store.index.includes(schoolId)) {
      writeStore(store);
    }
  },

  addSample(schoolId: string, sample: Sample) {
    const store = readStore();
    const list = store.series[schoolId] || [];
    list.push(sample);
    // keep last 30 days and cap total samples per series
    const cappedByDays = clampDays(list, 30);
    store.series[schoolId] = cappedByDays.length > MAX_SAMPLES_PER_SERIES
      ? cappedByDays.slice(-MAX_SAMPLES_PER_SERIES)
      : cappedByDays;
    if (!store.index.includes(schoolId)) store.index.push(schoolId);
    writeStore(store);
  },

  getSeries(schoolId: string, range: '24h' | '7d' | '30d', allIds?: string[]) {
    const store = readStore();

    const getSingle = (id: string): Sample[] => store.series[id] || [];

    const bucket = (list: Sample[], bucketMs: number, points: number) => {
      const now = Date.now();
      const out: { time: string; co2: number; pm25: number; voc: number }[] = [];
      for (let i = points - 1; i >= 0; i--) {
        const start = now - (i + 1) * bucketMs;
        const end = now - i * bucketMs;
        const bucketItems = list.filter(s => s.ts >= start && s.ts <= end);
        const last = list.filter(s => s.ts <= end).slice(-1)[0];
        const ref = bucketItems.length ? bucketItems : last ? [last] : [];
        const avg = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0);
        const co2 = ref.length ? avg(ref.map(s => s.co2)) : 0;
        const pm25 = ref.length ? avg(ref.map(s => s.pm25)) : 0;
        const voc = ref.length ? avg(ref.map(s => s.voc)) : 0;
        const label = bucketMs === 60 * 60 * 1000
          ? new Date(end).toTimeString().slice(0, 5)
          : new Date(end).toLocaleDateString();
        out.push({ time: label, co2, pm25, voc });
      }
      return out;
    };

    if (schoolId === 'all') {
      const baseIds = allIds && allIds.length ? allIds : store.index;
      // Use only schools that actually have history; if none, fall back to baseIds
      const ids = baseIds.filter((id) => (store.series[id] || []).length > 0);
      const useIds = ids.length ? ids : baseIds;
      const perId = useIds.map(getSingle);
      // average per bucket by aligning buckets on time windows
      const bucketMs = range === '24h' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
      const points = range === '24h' ? 24 : range === '7d' ? 7 : 30;

      // build per-id bucketed, then average across ids
      const bucketed = perId.map(list => bucket(list, bucketMs, points));
      const out: { time: string; co2: number; pm25: number; voc: number }[] = [];
      for (let i = 0; i < points; i++) {
        const time = bucketed[0]?.[i]?.time || '';
        const denom = bucketed.length || 1;
        const co2 = bucketed.reduce((sum, arr) => sum + (arr[i]?.co2 ?? 0), 0) / denom;
        const pm25 = bucketed.reduce((sum, arr) => sum + (arr[i]?.pm25 ?? 0), 0) / denom;
        const voc = bucketed.reduce((sum, arr) => sum + (arr[i]?.voc ?? 0), 0) / denom;
        out.push({ time, co2, pm25, voc });
      }
      return out;
    }

    const list = getSingle(schoolId);
    const bucketMs = range === '24h' ? 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
    const points = range === '24h' ? 24 : range === '7d' ? 7 : 30;
    return bucket(list, bucketMs, points);
  },
};
