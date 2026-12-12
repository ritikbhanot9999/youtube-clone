import React, { useMemo, useState } from 'react';
import { Upload, Play, Trash2, BarChart3 } from 'lucide-react';
import type { Channel, VideoItem } from '../types';
import { formatDuration, formatViews } from '../utils/format';
import { SafeImage } from './SafeImage';

interface StudioViewProps {
  videos: VideoItem[];
  channels: Record<string, Channel>;
  onOpenUpload: () => void;
  onPlayVideo: (videoId: string) => void;
  onDeleteVideo: (videoId: string) => void;
}

const DAILY_SERIES = [
  { day: 'Day 1', views: 41200, watchHrs: 3180 },
  { day: 'Day 4', views: 48900, watchHrs: 3640 },
  { day: 'Day 8', views: 45100, watchHrs: 3420 },
  { day: 'Day 12', views: 62400, watchHrs: 4890 },
  { day: 'Day 16', views: 71800, watchHrs: 5410 },
  { day: 'Day 20', views: 68200, watchHrs: 5190 },
  { day: 'Day 24', views: 89400, watchHrs: 6920 },
  { day: 'Day 28', views: 94600, watchHrs: 7480 },
];

export const StudioView: React.FC<StudioViewProps> = ({
  videos,
  channels,
  onOpenUpload,
  onPlayVideo,
  onDeleteVideo,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [filterQuery, setFilterQuery] = useState('');

  const totalViews = useMemo(
    () => videos.reduce((sum, v) => sum + v.views, 0),
    [videos]
  );
  const totalLikes = useMemo(
    () => videos.reduce((sum, v) => sum + v.likes, 0),
    [videos]
  );

  const filteredVideos = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return videos;
    return videos.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q) ||
        channels[v.channelId]?.name.toLowerCase().includes(q)
    );
  }, [videos, channels, filterQuery]);

  // SVG chart coordinate math
  const svgW = 760;
  const svgH = 210;
  const padX = 24;
  const padY = 20;
  const maxViews = Math.max(...DAILY_SERIES.map((d) => d.views));

  const points = DAILY_SERIES.map((d, i) => {
    const x = padX + (i / (DAILY_SERIES.length - 1)) * (svgW - padX * 2);
    const y = svgH - padY - (d.views / maxViews) * (svgH - padY * 2);
    return { ...d, x, y };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${
    svgH - padY
  } L ${points[0].x.toFixed(1)} ${svgH - padY} Z`;

  return (
    <div className="space-y-8">
      {/* Studio Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <BarChart3 className="w-6 h-6 text-red-600" />
            Creator Studio
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            Channel analytics, audience retention metrics, and catalog management.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-sm font-semibold text-white whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" /> Upload Video
        </button>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Total Catalog Views
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
            {formatViews(totalViews)}
          </p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            +18.4% vs previous 28d
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Watch Time (Hours)
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">40,130</p>
          <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400 font-mono tabular-nums">
            Avg 6m 42s per view
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Total Likes
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">
            {formatViews(totalLikes)}
          </p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 font-mono tabular-nums">
            98.7% positive ratio
          </p>
        </div>

        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-4">
          <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Published Videos
          </p>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{videos.length}</p>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Including Shorts & Uploads
          </p>
        </div>
      </div>

      {/* Interactive 28-Day Analytics Chart */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-semibold">28-Day Views Velocity</h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Hover over data points to inspect daily views and watch hours.
            </p>
          </div>
          {hoveredIdx !== null && (
            <div className="text-right font-mono tabular-nums text-xs">
              <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                {points[hoveredIdx].day}: {points[hoveredIdx].views.toLocaleString()} views
              </span>
              <span className="ml-3 text-neutral-500">
                {points[hoveredIdx].watchHrs.toLocaleString()} hrs
              </span>
            </div>
          )}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full h-52 overflow-visible"
            role="img"
            aria-label="28-day views chart"
          >
            <defs>
              <linearGradient id="studioArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#dc2626" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#dc2626" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid lines */}
            {[0.25, 0.5, 0.75, 1].map((t) => {
              const y = svgH - padY - t * (svgH - padY * 2);
              return (
                <line
                  key={t}
                  x1={padX}
                  x2={svgW - padX}
                  y1={y}
                  y2={y}
                  className="stroke-neutral-200 dark:stroke-neutral-800"
                  strokeDasharray="4 4"
                />
              );
            })}

            <path d={areaPath} fill="url(#studioArea)" />
            <path d={linePath} fill="none" stroke="#dc2626" strokeWidth="2.5" />

            {points.map((p, idx) => (
              <g
                key={p.day}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIdx === idx ? 6 : 4}
                  className="fill-red-600 stroke-white dark:stroke-neutral-900"
                  strokeWidth={2}
                />
                <text
                  x={p.x}
                  y={svgH - 2}
                  textAnchor="middle"
                  className="fill-neutral-500 text-[10px] font-mono"
                >
                  {p.day}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>

      {/* High-Density Content Management Table */}
      <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 overflow-hidden">
        <div className="px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">Channel Content</h2>
          <input
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter by title, channel, or category..."
            className="w-full sm:w-72 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-transparent px-3 py-1.5 text-xs outline-none focus:border-red-600"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] uppercase tracking-wider text-neutral-500">
                <th className="py-2.5 px-4 font-semibold">Video</th>
                <th className="py-2.5 px-4 font-semibold">Category</th>
                <th className="py-2.5 px-4 font-semibold text-right">Duration</th>
                <th className="py-2.5 px-4 font-semibold text-right">Views</th>
                <th className="py-2.5 px-4 font-semibold text-right">Likes</th>
                <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/80 text-xs sm:text-sm">
              {filteredVideos.map((v) => (
                <tr
                  key={v.id}
                  className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                >
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-3 min-w-[240px]">
                      <SafeImage
                        src={v.thumbnail}
                        alt={v.title}
                        className="w-16 aspect-video rounded object-cover shrink-0 border border-neutral-200 dark:border-neutral-800"
                      />
                      <div className="min-w-0">
                        <p className="font-medium truncate max-w-xs">{v.title}</p>
                        <p className="text-xs text-neutral-500 truncate">
                          {channels[v.channelId]?.name} · {v.publishedAt}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
                    {v.category}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                    {formatDuration(v.duration)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {v.views.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {v.likes.toLocaleString()}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onPlayVideo(v.id)}
                        aria-label={`Watch ${v.title}`}
                        className="p-1.5 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700"
                      >
                        <Play className="w-4 h-4" />
                      </button>
                      {v.id.startsWith('v-user-') && (
                        <button
                          type="button"
                          onClick={() => onDeleteVideo(v.id)}
                          aria-label={`Delete ${v.title}`}
                          className="p-1.5 rounded-md text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
