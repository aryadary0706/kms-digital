import React, { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  registerables,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import dayjs from 'dayjs';
import Button from '../../components/ui/Button';
import { useEffect } from 'react';
import bbPria from '../../json/ZScoreBeratBadanLakiLaki.json';
import bbPerempuan from '../../json/ZScoreBeratBadanPerempuan.json';
import tbPria from '../../json/ZScorePanjangBadanLakiLaki.json';
import tbPerempuan from '../../json/ZScorePanjangBadanPerempuan.json';
import lkPria from '../../json/ZScoreLingkarKepalaLakiLaki.json';
import lkPerempuan from '../../json/ZScoreLingkarKepalaPerempuan.json';
import bbtbPria24 from '../../json/ZScoreBeratTinggiBadanLakiLaki24.json';
import bbtbPria60 from '../../json/ZScoreBeratTinggiBadanLakiLaki60.json';
import bbtbPerempuan24 from '../../json/ZScoreBeratTinggiBadanPerempuan24.json';
import bbtbPerempuan60 from '../../json/ZScoreBeratTinggiBadanPerempuan60.json';

import { monthDiff } from '../../utils/monthDiff';
import { roundPbToHalfStep } from '../pengukuran/statusGizi';

function useIsMobile(breakpoint = 640) {
  const get = () => typeof window !== 'undefined' && window.innerWidth < breakpoint;
  const [isMobile, setIsMobile] = useState(get);
  useEffect(() => {
    const onResize = () => setIsMobile(get());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isMobile;
}

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ...registerables
);

const MONTH_LABELS = Array.from({ length: 61 }, (_, i) => i);


function mapDataByMonth(data, tanggalLahir, field) {
  const result = Array(61).fill(null);
  if (!tanggalLahir) return result;
  [...(data ?? [])]
    .sort((a, b) => dayjs(a.date).diff(dayjs(b.date)))
    .forEach((it) => {
      const umur = monthDiff(dayjs(tanggalLahir), dayjs(it.date));
      if (umur >= 0 && umur <= 60 && it[field] != null) {
        result[umur] = Number(it[field]);
      }
    });
  return result;
}

function mapGiziByPb(data, tanggalLahir, ref, use24) {
  const index = new Map<number, number>(
    ref.map((r, i) => [parseFloat(r.pb), i] as [number, number])
  );
  const result = Array(ref.length).fill(null);
  if (!tanggalLahir) return result;
  [...(data ?? [])]
    .sort((a, b) => dayjs(a.date).diff(dayjs(b.date)))
    .forEach((it) => {
      const umur = monthDiff(dayjs(tanggalLahir), dayjs(it.date));
      if (umur < 0 || umur > 60) return;
      if ((umur <= 24) !== use24) return;
      if (it.tinggi == null || it.berat == null) return;
      const i = index.get(roundPbToHalfStep(Number(it.tinggi)));
      if (i != null) result[i] = Number(it.berat);
    });
  return result;
}

const SD_COLORS = {
  SD3: 'rgb(255, 0, 55)',
  SD2: 'rgb(255, 137, 163)',
  SD1: 'rgb(234, 255, 0)',
  MEDIAN: 'rgb(154, 255, 136)',
};
const SD_BG = {
  SD3: 'rgba(255, 0, 55, 0.5)',
  SD2: 'rgba(255, 0, 55, 0.5)',
  SD1: 'rgba(238, 255, 0, 0.5)',
  MEDIAN: 'rgba(0, 255, 30, 0.5)',
};

function buildAgeDatasets(genderRef, dataPoints, pointRadius) {
  return [
    {
      data: dataPoints,
      pointBackgroundColor: 'black',
      borderColor: 'black',
      type: 'scatter',
      showLine: false,
      pointRadius,
      label: 'Data Anak',
    },
    { data: genderRef.map((d) => d.SD3neg), borderColor: SD_COLORS.SD3, backgroundColor: SD_BG.SD3, type: 'line', label: 'SD -3' },
    { data: genderRef.map((d) => d.SD2neg), borderColor: SD_COLORS.SD2, backgroundColor: SD_BG.SD2, type: 'line', label: 'SD -2' },
    { data: genderRef.map((d) => d.SD1neg), borderColor: SD_COLORS.SD1, backgroundColor: SD_BG.SD1, type: 'line', label: 'SD -1' },
    { data: genderRef.map((d) => d.median), borderColor: SD_COLORS.MEDIAN, backgroundColor: SD_BG.MEDIAN, type: 'line', label: 'Median' },
    { data: genderRef.map((d) => d.SD1pos), borderColor: SD_COLORS.SD1, backgroundColor: SD_BG.SD1, type: 'line', label: 'SD +1' },
    { data: genderRef.map((d) => d.SD2pos), borderColor: SD_COLORS.SD2, backgroundColor: SD_BG.SD2, type: 'line', label: 'SD +2' },
    { data: genderRef.map((d) => d.SD3pos), borderColor: SD_COLORS.SD3, backgroundColor: SD_BG.SD3, type: 'line', label: 'SD +3' },
  ];
}

function ageChartOptions(yLabel, unit, shortLabel, xTickLimit) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        title: { display: true, text: `${yLabel} (${unit})`, font: { size: 14 } },
        ticks: { font: { size: 12 }, precision: 1 },
      },
      x: {
        title: { display: true, text: 'Umur (Bulan)', font: { size: 14 } },
        ticks: { maxTicksLimit: xTickLimit, autoSkip: true, font: { size: 12 } },
        min: 0,
        max: 60,
      },
    },
    elements: { point: { radius: 0, pointStyle: 'circle' } },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: true,
        mode: 'nearest',
        intersect: false,
        callbacks: {
          label: (ctx) => `${shortLabel}: ${ctx.parsed.y} ${unit}`,
        },
      },
      title: {
        display: true,
        text: `${yLabel} berdasarkan Umur`,
        font: { size: 16 },
        padding: { top: 10, bottom: 20 },
      },
    },
  };
}

const CHART_TABS = [
  { key: 'BB', label: 'Berat Badan' },
  { key: 'TB', label: 'Tinggi Badan' },
  { key: 'LK', label: 'Lingkar Kepala' },
  { key: 'Gizi', label: 'Gizi' },
];

/**
 * printMode: tampilkan keempat chart bertumpuk tanpa tab dan tanpa animasi,
 * untuk dicetak ke PDF.
 */
export default function ChartWHO({ anak, pengukuran, printMode = false }) {
  const [tab, setTab] = useState('BB');

  const isMobile = useIsMobile();
  const xTickLimit = printMode ? 13 : isMobile ? 12 : 61;
  const pointRadius = printMode ? 4 : isMobile ? 3 : 5
  const gender = anak?.gender;
  const tanggalLahir = anak?.tanggal_lahir;

  const latest = [...(pengukuran ?? [])].sort((a, b) =>
    dayjs(b.date).diff(dayjs(a.date))
  )[0];
  const ageLatest =
    latest && tanggalLahir ? monthDiff(dayjs(tanggalLahir), dayjs(latest.date)) : 0;
  const use24 = ageLatest <= 24;

  const xName = use24 ? 'Panjang Badan' : 'Tinggi Badan';

  const refGizi = gender === 'LAKI_LAKI' ? use24 ? bbtbPria24 : bbtbPria60 : use24 ? bbtbPerempuan24 : bbtbPerempuan60;

  const pbLabels = refGizi.map((r) => parseFloat(r.pb));

  const dataBB = mapDataByMonth(pengukuran, tanggalLahir, 'berat');
  const dataTB = mapDataByMonth(pengukuran, tanggalLahir, 'tinggi');
  const dataLK = mapDataByMonth(pengukuran, tanggalLahir, 'lingkar_kepala');
  const dataGizi = mapGiziByPb(pengukuran, tanggalLahir, refGizi, use24);

  const refBB = gender === 'LAKI_LAKI' ? bbPria : bbPerempuan;
  const refTB = gender === 'LAKI_LAKI' ? tbPria : tbPerempuan;
  const refLK = gender === 'LAKI_LAKI' ? lkPria : lkPerempuan;

  const charts = {
    BB: {
      data: { labels: MONTH_LABELS, datasets: buildAgeDatasets(refBB, dataBB, pointRadius) },
      options: ageChartOptions('Berat Badan', 'kg', 'Berat', xTickLimit),
    },
    TB: {
      data: { labels: MONTH_LABELS, datasets: buildAgeDatasets(refTB, dataTB, pointRadius) },
      options: ageChartOptions('Tinggi Badan', 'cm', 'Tinggi', xTickLimit),
    },
    LK: {
      data: { labels: MONTH_LABELS, datasets: buildAgeDatasets(refLK, dataLK, pointRadius) },
      options: ageChartOptions('Lingkar Kepala', 'cm', 'Lingkar Kepala', xTickLimit),
    },
    Gizi: {
      data: { labels: pbLabels, datasets: buildAgeDatasets(refGizi, dataGizi, pointRadius) },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            title: { display: true, text: 'Berat Badan (kg)', font: { size: 14 } },
            ticks: { font: { size: 12 }, precision: 1 },
          },
          x: {
            title: { display: true, text: `${xName} (cm)`, font: { size: 14 } },
            ticks: { maxTicksLimit: xTickLimit, autoSkip: true, font: { size: 12 } },
            //min: 45,
            //max: 110,
          },
        },
        elements: { point: { radius: 0, pointStyle: 'circle' } },
        plugins: {
          legend: { display: false },
          tooltip: {
            enabled: true,
            mode: 'nearest',
            intersect: false,
            callbacks: {
              label: (ctx) => `Berat: ${ctx.parsed.y} kg, ${xName}: ${ctx.label} cm`,
            },
          },
          title: {
            display: true,
            text: `Berat Badan berdasarkan ${xName}`,
            font: { size: 16 },
            padding: { top: 10, bottom: 20 },
          },
        },
      },
    },
  };

  if (printMode) {
    return (
      <div className="flex flex-col gap-[17px]">
        {CHART_TABS.map((t) => (
          <div
            key={t.key}
            className="w-full h-[360px] p-[13px] bg-white border border-light-ash rounded-default break-inside-avoid"
          >
            <Line
              data={charts[t.key].data}
              options={{ ...charts[t.key].options, animation: false }}
            />
          </div>
        ))}
      </div>
    );
  }

  const current = charts[tab];

  return (
    <div>
      <div className="flex gap-2 mb-4 flex-wrap">
        {CHART_TABS.map((t) => (
          <Button
            key={t.key}
            variant={tab === t.key ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </Button>
        ))}
      </div>
      <div className="w-full h-[62vw] min-h-[320px] max-h-[500px] p-[13px] sm:p-[17px] bg-white border border-light-ash rounded-default">
        <Line data={current.data} options={current.options} />
      </div>
    </div>
  );
}
