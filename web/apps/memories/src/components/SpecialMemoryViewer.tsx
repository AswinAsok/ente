import type { EnteFile } from "ente-media/file";
import { fileCreationPhotoDate } from "ente-media/file-metadata";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { PhotoImage } from "./PublicMemoryMedia";
import type { MemoryViewerProps } from "./PublicMemoryViewerShared";
import styles from "./SpecialMemoryViewer.module.css";

const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });
const shortDate = new Intl.DateTimeFormat(undefined, {
    month: "long",
    day: "numeric",
});
const monthName = new Intl.DateTimeFormat(undefined, { month: "long" });

interface SpecialViewerProps extends Pick<
    MemoryViewerProps,
    "files" | "memoryName"
> {
    format: "thenAndNow" | "yearInAFlash";
}

export default function SpecialMemoryViewer({
    format,
    files,
    memoryName,
}: SpecialViewerProps) {
    return format === "thenAndNow" ? (
        <ThenAndNow then={files[0]!} now={files[1]!} title={memoryName} />
    ) : (
        <YearInAFlash files={files} title={memoryName} />
    );
}

function ThenAndNow({
    then,
    now,
    title,
}: {
    then: EnteFile;
    now: EnteFile;
    title: string;
}) {
    const [split, setSplit] = useState(50);
    const drag = useRef<{ x: number; moved: boolean } | undefined>(undefined);
    const setSplitFromPointer = (event: PointerEvent<HTMLInputElement>) => {
        const { left, width } = event.currentTarget.getBoundingClientRect();
        setSplit(
            Math.max(
                0,
                Math.min(
                    100,
                    Math.round(((event.clientX - left) / width) * 100),
                ),
            ),
        );
    };

    return (
        <main className={styles.viewer}>
            <header className={styles.header}>
                <div className={styles.progress} aria-hidden="true">
                    <span>
                        <i className={styles.comparisonProgress} />
                    </span>
                </div>
                <h1>{title}</h1>
            </header>
            <div className={styles.stage}>
                <div className={styles.comparison}>
                    <div className={styles.frame} aria-hidden="true">
                        <PhotoImage file={now} fillFrame objectFit="cover" />
                        <div
                            className={styles.layer}
                            style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
                        >
                            <PhotoImage
                                file={then}
                                fillFrame
                                objectFit="cover"
                            />
                        </div>
                    </div>
                    <div
                        className={styles.divider}
                        style={{ left: `${split}%` }}
                        aria-hidden="true"
                    >
                        <span>Ⅲ</span>
                    </div>
                    <input
                        className={styles.compareInput}
                        type="range"
                        aria-label="Compare Then and Now"
                        aria-valuetext={`${split}% Then`}
                        min={0}
                        max={100}
                        value={split}
                        onChange={(event) =>
                            setSplit(event.currentTarget.valueAsNumber)
                        }
                        onPointerDown={(event) => {
                            if (!event.isPrimary || event.button !== 0) return;
                            event.preventDefault();
                            event.currentTarget.focus();
                            event.currentTarget.setPointerCapture(
                                event.pointerId,
                            );
                            drag.current = { x: event.clientX, moved: false };
                        }}
                        onPointerMove={(event) => {
                            if (!event.isPrimary || !drag.current) return;
                            if (
                                drag.current.moved ||
                                Math.abs(event.clientX - drag.current.x) > 3
                            ) {
                                drag.current.moved = true;
                                setSplitFromPointer(event);
                            }
                        }}
                        onPointerUp={(event) => {
                            if (!event.isPrimary || !drag.current) return;
                            if (drag.current.moved) setSplitFromPointer(event);
                            else {
                                const { left, width } =
                                    event.currentTarget.getBoundingClientRect();
                                setSplit(
                                    event.clientX - left < width / 2 ? 100 : 0,
                                );
                            }
                            drag.current = undefined;
                        }}
                        onLostPointerCapture={() => {
                            drag.current = undefined;
                        }}
                    />
                </div>
                <div className={styles.dates}>
                    <button
                        type="button"
                        aria-label="Show then photo"
                        aria-pressed={split === 100}
                        onClick={() => setSplit(100)}
                    >
                        {fullDate.format(fileCreationPhotoDate(then))} ›
                    </button>
                    <button
                        type="button"
                        aria-label="Show now photo"
                        aria-pressed={split === 0}
                        onClick={() => setSplit(0)}
                    >
                        {fullDate.format(fileCreationPhotoDate(now))} ›
                    </button>
                </div>
            </div>
        </main>
    );
}

function YearInAFlash({ files, title }: { files: EnteFile[]; title: string }) {
    const [index, setIndex] = useState(0);
    const [readyIndex, setReadyIndex] = useState(-1);
    const [playing, setPlaying] = useState(true);
    const [scrubbing, setScrubbing] = useState(false);
    const reelDrag = useRef<{ x: number; index: number } | undefined>(
        undefined,
    );
    const lastIndex = files.length - 1;
    const finished = index === lastIndex && !playing;
    const dates = files.map(fileCreationPhotoDate);
    const date = dates[index]!;
    const currentMonth = date.getMonth();
    const seek = (next: number) =>
        setIndex(Math.max(0, Math.min(lastIndex, next)));

    useEffect(() => {
        if (!playing || scrubbing || readyIndex !== index) return;
        const linger =
            1 - Math.sin(Math.PI * (lastIndex ? index / lastIndex : 0));
        const timer = window.setTimeout(
            () => {
                if (index === lastIndex) setPlaying(false);
                else setIndex(index + 1);
            },
            380 + 520 * linger * linger,
        );
        return () => window.clearTimeout(timer);
    }, [index, lastIndex, playing, readyIndex, scrubbing]);

    return (
        <main className={`${styles.viewer} ${styles.year}`}>
            <header className={styles.header}>
                <div
                    className={styles.progress}
                    aria-label={`Month ${currentMonth + 1} of 12`}
                >
                    {Array.from({ length: 12 }, (_, month) => {
                        const inMonth = dates.filter(
                            (value) => value.getMonth() === month,
                        ).length;
                        const shown = dates.filter(
                            (value, frame) =>
                                frame <= index && value.getMonth() === month,
                        ).length;
                        const progress = inMonth
                            ? shown / inMonth
                            : Number(month < currentMonth);
                        return (
                            <span key={month}>
                                <i style={{ width: `${progress * 100}%` }} />
                            </span>
                        );
                    })}
                </div>
                <div className={styles.headingRow}>
                    <div>
                        <h1>{title}</h1>
                        <p>{shortDate.format(date)}</p>
                    </div>
                    <button
                        type="button"
                        className={styles.playback}
                        aria-label={
                            playing ? "Pause" : finished ? "Replay" : "Play"
                        }
                        onClick={() => {
                            if (finished) seek(0);
                            setPlaying(!playing);
                        }}
                    >
                        {playing ? "Ⅱ" : finished ? "↻" : "▶"}
                    </button>
                </div>
            </header>
            <div className={styles.stage}>
                <div
                    className={styles.frame}
                    aria-label={shortDate.format(date)}
                >
                    {files
                        .slice(Math.max(0, index - 1), index + 2)
                        .map((file, offset) => {
                            const frame = Math.max(0, index - 1) + offset;
                            return (
                                <div
                                    key={file.id}
                                    className={styles.layer}
                                    style={{ opacity: frame === index ? 1 : 0 }}
                                >
                                    <PhotoImage
                                        file={file}
                                        fillFrame
                                        objectFit="cover"
                                        thumbnailOnly
                                        onThumbnailResolved={
                                            frame === index
                                                ? () => setReadyIndex(frame)
                                                : undefined
                                        }
                                    />
                                </div>
                            );
                        })}
                    <span className={styles.month} key={currentMonth}>
                        {monthName.format(date)}
                    </span>
                </div>
                <div className={styles.reel}>
                    {files
                        .slice(Math.max(0, index - 4), index + 5)
                        .map((file, offset) => {
                            const frame = Math.max(0, index - 4) + offset;
                            const distance = frame - index;
                            return (
                                <div
                                    key={file.id}
                                    className={styles.print}
                                    aria-hidden="true"
                                    data-current={distance === 0}
                                    style={{
                                        transform: `translateX(calc(-50% + ${distance * 84}px)) translateY(${Math.abs(distance) * 5}px) rotateY(${-distance * 13}deg) scale(${1 - Math.abs(distance) * 0.11})`,
                                        zIndex: 5 - Math.abs(distance),
                                    }}
                                >
                                    <PhotoImage
                                        file={file}
                                        fillFrame
                                        objectFit="cover"
                                        thumbnailOnly
                                        showLoadingOverlay={false}
                                    />
                                </div>
                            );
                        })}
                    <input
                        className={styles.reelInput}
                        type="range"
                        aria-label="Scrub through the year"
                        aria-valuetext={shortDate.format(date)}
                        min={0}
                        max={lastIndex}
                        value={index}
                        onChange={(event) =>
                            seek(event.currentTarget.valueAsNumber)
                        }
                        onPointerDown={(event) => {
                            event.preventDefault();
                            event.currentTarget.focus();
                            event.currentTarget.setPointerCapture(
                                event.pointerId,
                            );
                            reelDrag.current = { x: event.clientX, index };
                            setScrubbing(true);
                        }}
                        onPointerMove={(event) => {
                            if (reelDrag.current)
                                seek(
                                    reelDrag.current.index +
                                        Math.round(
                                            (reelDrag.current.x -
                                                event.clientX) /
                                                48,
                                        ),
                                );
                        }}
                        onPointerUp={(event) => {
                            if (
                                reelDrag.current &&
                                Math.abs(reelDrag.current.x - event.clientX) < 5
                            ) {
                                const { left, width } =
                                    event.currentTarget.getBoundingClientRect();
                                seek(
                                    reelDrag.current.index +
                                        Math.round(
                                            (event.clientX - left - width / 2) /
                                                84,
                                        ),
                                );
                            }
                        }}
                        onLostPointerCapture={() => {
                            reelDrag.current = undefined;
                            setScrubbing(false);
                        }}
                    />
                </div>
            </div>
        </main>
    );
}
