"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import Image from "next/image";

type AnimationType = "draw" | "fade" | "pop";

type ShapeVariant = "rectangle" | "circle" | "triangle" | "underline";

type SceneItemType = "text" | "shape" | "sketch" | "image";

interface SceneItemBase {
  id: string;
  type: SceneItemType;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  appear: number;
  duration: number;
  animation: AnimationType;
}

interface TextItem extends SceneItemBase {
  type: "text";
  content: string;
  fontSize: number;
  color: string;
  align: "left" | "center" | "right";
}

interface ShapeItem extends SceneItemBase {
  type: "shape";
  color: string;
  variant: ShapeVariant;
  strokeWidth: number;
}

interface SketchItem extends SceneItemBase {
  type: "sketch";
  stroke: string;
  svgPath: string;
  viewBox: string;
  strokeWidth: number;
}

interface ImageItem extends SceneItemBase {
  type: "image";
  src: string;
  fit: "contain" | "cover";
  borderRadius: number;
}

type SceneItem = TextItem | ShapeItem | SketchItem | ImageItem;

interface Scene {
  id: string;
  name: string;
  background: string;
  duration: number;
  items: SceneItem[];
}

type DragMode = "move" | "resize";

interface DragState {
  itemId: string;
  mode: DragMode;
  origin: {
    pointerX: number;
    pointerY: number;
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

const sketchLibrary: Array<{
  id: string;
  name: string;
  svgPath: string;
  viewBox: string;
}> = [
  {
    id: "lightbulb",
    name: "Light Bulb",
    viewBox: "0 0 120 180",
    svgPath:
      "M60 10c-24 0-44 20-44 44 0 18 10 34 26 40 2 22 8 30 18 36l-20 0 0 12 60 0 0-12-20 0c10-6 16-14 18-36 16-6 26-22 26-40 0-24-20-44-44-44z M48 146l24 0",
  },
  {
    id: "chat",
    name: "Chat Bubbles",
    viewBox: "0 0 200 160",
    svgPath:
      "M40 20c-18 0-32 14-32 32 0 18 14 32 32 32l6 0 0 20 24-20 58 0c18 0 32-14 32-32 0-18-14-32-32-32l-88 0z M120 84l6 0c18 0 32 14 32 32 0 18-14 32-32 32l-24 0-24 20 0-20-22 0c-18 0-32-14-32-32 0-18 14-32 32-32l64 0z",
  },
  {
    id: "target",
    name: "Target",
    viewBox: "0 0 200 200",
    svgPath:
      "M100 20c-44 0-80 36-80 80s36 80 80 80 80-36 80-80-36-80-80-80z M100 60c-22 0-40 18-40 40s18 40 40 40 40-18 40-40-18-40-40-40z M100 90c-6 0-10 4-10 10s4 10 10 10 10-4 10-10-4-10-10-10z",
  },
  {
    id: "arrow",
    name: "Arrow",
    viewBox: "0 0 200 120",
    svgPath:
      "M10 60l140 0-32-28 12-12 52 40-52 40-12-12 32-28-140 0z",
  },
];

const shapeOptions: Array<{ label: string; value: ShapeVariant }>[] = [
  [
    { label: "Rectangle", value: "rectangle" },
    { label: "Circle", value: "circle" },
  ],
  [
    { label: "Triangle", value: "triangle" },
    { label: "Underline", value: "underline" },
  ],
];

const defaultScene: Scene = {
  id: "scene-1",
  name: "Scene 1",
  background: "#fdfdfc",
  duration: 12,
  items: [
    {
      id: "title",
      type: "text",
      name: "Title",
      x: 15,
      y: 18,
      width: 70,
      height: 20,
      rotation: 0,
      appear: 0,
      duration: 3.5,
      animation: "draw",
      content: "নিজের আইডিয়া বোঝাতে সেরা হোয়াইটবোর্ড এনিমেশন",
      fontSize: 36,
      color: "#0f172a",
      align: "center",
    },
    {
      id: "support-text",
      type: "text",
      name: "Subtitle",
      x: 18,
      y: 44,
      width: 65,
      height: 24,
      rotation: 0,
      appear: 2.5,
      duration: 4,
      animation: "fade",
      content:
        "স্টোরিবোর্ড, স্কেচ লাইব্রেরি আর হাতে আঁকার অ্যানিমেশন সবই এখানে।",
      fontSize: 22,
      color: "#1f2937",
      align: "left",
    },
    {
      id: "bulb",
      type: "sketch",
      name: "Lightbulb",
      x: 70,
      y: 52,
      width: 18,
      height: 30,
      rotation: -10,
      appear: 1.2,
      duration: 3,
      animation: "draw",
      stroke: "#0369a1",
      svgPath: sketchLibrary[0].svgPath,
      viewBox: sketchLibrary[0].viewBox,
      strokeWidth: 4,
    },
    {
      id: "underline",
      type: "shape",
      name: "Underline",
      x: 20,
      y: 36,
      width: 60,
      height: 8,
      rotation: 0,
      appear: 0.5,
      duration: 2.5,
      animation: "draw",
      color: "#f97316",
      variant: "underline",
      strokeWidth: 5,
    },
  ],
};

function createSceneName(index: number) {
  return `Scene ${index + 1}`;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function sortItems(items: SceneItem[]) {
  return [...items].sort((a, b) => a.appear - b.appear);
}

function getActiveItem(items: SceneItem[], time: number): SceneItem | null {
  const ordered = sortItems(items);
  return ordered.find((item) => time >= item.appear && time <= item.appear + item.duration) ?? null;
}

export default function Home() {
  const [scenes, setScenes] = useState<Scene[]>([defaultScene]);
  const [selectedSceneId, setSelectedSceneId] = useState<string>(defaultScene.id);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(defaultScene.items[0]?.id ?? null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const rafRef = useRef<number | null>(null);
  const playStartRef = useRef<number>(0);

  const selectedScene = useMemo(
    () => scenes.find((scene) => scene.id === selectedSceneId) ?? scenes[0],
    [scenes, selectedSceneId],
  );

  const effectiveSelectedItemId = useMemo(() => {
    if (!selectedScene) return null;
    if (selectedItemId && selectedScene.items.some((item) => item.id === selectedItemId)) {
      return selectedItemId;
    }
    return selectedScene.items[0]?.id ?? null;
  }, [selectedScene, selectedItemId]);

  const selectedItem = useMemo(() => {
    if (!selectedScene) return null;
    if (!effectiveSelectedItemId) return null;
    return selectedScene.items.find((item) => item.id === effectiveSelectedItemId) ?? null;
  }, [selectedScene, effectiveSelectedItemId]);

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      if (!dragRef.current || !canvasRef.current) return;
      event.preventDefault();
      const bounds = canvasRef.current.getBoundingClientRect();
      const pointerX = ((event.clientX - bounds.left) / bounds.width) * 100;
      const pointerY = ((event.clientY - bounds.top) / bounds.height) * 100;
      const { mode, itemId, origin } = dragRef.current;

      setScenes((prev) =>
        prev.map((scene) => {
          if (scene.id !== selectedSceneId) return scene;
          return {
            ...scene,
            items: scene.items.map((item) => {
              if (item.id !== itemId) return item;
              if (mode === "move") {
                const nextX = clamp(pointerX - origin.pointerX + origin.x, 0, 100 - item.width);
                const nextY = clamp(pointerY - origin.pointerY + origin.y, 0, 100 - item.height);
                return { ...item, x: nextX, y: nextY };
              }
              const deltaX = pointerX - origin.pointerX;
              const deltaY = pointerY - origin.pointerY;
              const newWidth = clamp(origin.width + deltaX, 6, 100 - origin.x);
              const newHeight = clamp(origin.height + deltaY, 6, 100 - origin.y);
              return { ...item, width: newWidth, height: newHeight };
            }),
          };
        }),
      );
    };

    const handlePointerUp = () => {
      dragRef.current = null;
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [selectedSceneId]);

  useEffect(() => {
    if (!isPlaying || !selectedScene) return;

    const step = (time: number) => {
      const elapsed = (time - playStartRef.current) / 1000;
      const clamped = elapsed >= selectedScene.duration ? selectedScene.duration : elapsed;
      setPlayhead(clamped);
      if (clamped >= selectedScene.duration) {
        setIsPlaying(false);
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isPlaying, selectedScene, playStartRef]);

  const handlePlay = () => {
    if (!selectedScene) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    playStartRef.current = performance.now() - playhead * 1000;
    setIsPlaying(true);
  };

  const handlePause = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    playStartRef.current = performance.now() - playhead * 1000;
    setIsPlaying(false);
  };

  const updateScene = (updater: (scene: Scene) => Scene) => {
    setScenes((prev) => prev.map((scene) => (scene.id === selectedSceneId ? updater(scene) : scene)));
  };

  const addScene = () => {
    setScenes((prev) => {
      const index = prev.length;
      const newScene: Scene = {
        id: crypto.randomUUID(),
        name: createSceneName(index),
        background: "#ffffff",
        duration: 10,
        items: [],
      };
      setSelectedSceneId(newScene.id);
      setSelectedItemId(null);
      return [...prev, newScene];
    });
  };

  const duplicateScene = (sceneId: string) => {
    setScenes((prev) => {
      const scene = prev.find((s) => s.id === sceneId);
      if (!scene) return prev;
      const cloned: Scene = {
        ...scene,
        id: crypto.randomUUID(),
        name: `${scene.name} Copy`,
        items: scene.items.map((item) => ({ ...item, id: crypto.randomUUID() })),
      };
      setSelectedSceneId(cloned.id);
      setSelectedItemId(cloned.items[0]?.id ?? null);
      return [...prev, cloned];
    });
  };

  const deleteScene = (sceneId: string) => {
    setScenes((prev) => {
      if (prev.length === 1) return prev;
      const filtered = prev.filter((scene) => scene.id !== sceneId);
      if (selectedSceneId === sceneId) {
        setSelectedSceneId(filtered[0]?.id ?? "");
        setSelectedItemId(filtered[0]?.items[0]?.id ?? null);
      }
      return filtered;
    });
  };

  const createTextItem = () => {
    const newItem: TextItem = {
      id: crypto.randomUUID(),
      type: "text",
      name: "Text",
      x: 20,
      y: 30,
      width: 50,
      height: 20,
      rotation: 0,
      appear: clamp(playhead, 0, selectedScene?.duration ?? 10),
      duration: 3,
      animation: "draw",
      content: "নতুন লেখা",
      fontSize: 26,
      color: "#111827",
      align: "left",
    };

    updateScene((scene) => ({ ...scene, items: [...scene.items, newItem] }));
    setSelectedItemId(newItem.id);
  };

  const createShapeItem = (variant: ShapeVariant) => {
    const newItem: ShapeItem = {
      id: crypto.randomUUID(),
      type: "shape",
      name: variant.charAt(0).toUpperCase() + variant.slice(1),
      x: 40,
      y: 40,
      width: variant === "underline" ? 40 : 24,
      height: variant === "underline" ? 8 : 24,
      rotation: 0,
      appear: clamp(playhead, 0, selectedScene?.duration ?? 10),
      duration: 2.6,
      animation: "draw",
      color: variant === "underline" ? "#fb923c" : "#2563eb",
      variant,
      strokeWidth: 4,
    };
    updateScene((scene) => ({ ...scene, items: [...scene.items, newItem] }));
    setSelectedItemId(newItem.id);
  };

  const createSketchItem = (assetId: string) => {
    const asset = sketchLibrary.find((sketch) => sketch.id === assetId);
    if (!asset) return;
    const newItem: SketchItem = {
      id: crypto.randomUUID(),
      type: "sketch",
      name: asset.name,
      x: 50,
      y: 50,
      width: 22,
      height: 22,
      rotation: 0,
      appear: clamp(playhead, 0, selectedScene?.duration ?? 10),
      duration: 3,
      animation: "draw",
      stroke: "#111827",
      svgPath: asset.svgPath,
      viewBox: asset.viewBox,
      strokeWidth: 3,
    };
    updateScene((scene) => ({ ...scene, items: [...scene.items, newItem] }));
    setSelectedItemId(newItem.id);
  };

  const createImageItem = () => {
    const newItem: ImageItem = {
      id: crypto.randomUUID(),
      type: "image",
      name: "Image",
      x: 30,
      y: 52,
      width: 30,
      height: 32,
      rotation: 0,
      appear: clamp(playhead, 0, selectedScene?.duration ?? 10),
      duration: 3,
      animation: "fade",
      src: "https://images.unsplash.com/photo-1529333166437-7750a6dd5a70?auto=format&fit=crop&w=800&q=80",
      fit: "contain",
      borderRadius: 10,
    };
    updateScene((scene) => ({ ...scene, items: [...scene.items, newItem] }));
    setSelectedItemId(newItem.id);
  };

  const removeItem = (itemId: string) => {
    updateScene((scene) => {
      const filtered = scene.items.filter((item) => item.id !== itemId);
      setSelectedItemId(filtered[0]?.id ?? null);
      return { ...scene, items: filtered };
    });
  };

  const updateItem = <T extends SceneItem>(itemId: string, updater: (item: T) => T) => {
    updateScene((scene) => ({
      ...scene,
      items: scene.items.map((item) => (item.id === itemId ? updater(item as T) : item)),
    }));
  };

  const handlePointerDown = (mode: DragMode, item: SceneItem, event: ReactPointerEvent<HTMLDivElement>) => {
    event.stopPropagation();
    event.preventDefault();
    if (!canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const pointerX = ((event.clientX - bounds.left) / bounds.width) * 100;
    const pointerY = ((event.clientY - bounds.top) / bounds.height) * 100;

    dragRef.current = {
      itemId: item.id,
      mode,
      origin: {
        pointerX,
        pointerY,
        x: item.x,
        y: item.y,
        width: item.width,
        height: item.height,
      },
    };
    setSelectedItemId(item.id);
  };

  const playProgress = selectedScene ? (playhead / selectedScene.duration) * 100 : 0;
  const activeItem = selectedScene ? getActiveItem(selectedScene.items, playhead) : null;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100 font-display text-slate-800">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative h-10 w-10">
            <Image src="/hand.svg" alt="Hand" fill sizes="40px" className="object-contain" />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Storyboard Studio</h1>
            <p className="text-sm text-slate-500">VidScribe শৈলীর হোয়াইটবোর্ড অ্যানিমেশন তৈরি করুন</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={isPlaying ? handlePause : handlePlay}
            className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow hover:bg-slate-700"
          >
            {isPlaying ? "Pause" : "Preview"}
          </button>
          <button
            onClick={() => setPlayhead(0)}
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Reset
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <aside className="flex w-64 flex-col border-r border-slate-200 bg-white">
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Scenes</h2>
            <button
              onClick={addScene}
              className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-800"
            >
              Add
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            {scenes.map((scene) => (
              <button
                key={scene.id}
                onClick={() => {
                  setSelectedSceneId(scene.id);
                  setSelectedItemId(scene.items[0]?.id ?? null);
                  setPlayhead(0);
                  setIsPlaying(false);
                }}
                className={`flex w-full flex-col items-start gap-1 border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
                  scene.id === selectedSceneId ? "bg-slate-100" : ""
                }`}
              >
                <span className="text-sm font-medium text-slate-800">{scene.name}</span>
                <span className="text-xs text-slate-500">{scene.duration.toFixed(1)}s • {scene.items.length} layers</span>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      duplicateScene(scene.id);
                    }}
                    className="rounded border border-slate-200 px-2 py-0.5 text-xs text-slate-500 hover:border-slate-300 hover:text-slate-700"
                  >
                    Duplicate
                  </button>
                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      deleteScene(scene.id);
                    }}
                    className="rounded border border-rose-200 px-2 py-0.5 text-xs text-rose-500 hover:bg-rose-50"
                    disabled={scenes.length === 1}
                  >
                    Remove
                  </button>
                </div>
              </button>
            ))}
          </div>
        </aside>

        <main className="flex flex-1 flex-col overflow-hidden">
          <div className="flex w-full flex-1 overflow-hidden">
            <section className="relative flex flex-1 flex-col items-center justify-center gap-3 bg-slate-100 px-4 pb-4 pt-6">
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-full border border-slate-200 bg-white/80 px-4 py-2 shadow-sm backdrop-blur">
                <button
                  onClick={createTextItem}
                  className="rounded-full bg-slate-900 px-4 py-1.5 text-xs font-medium uppercase tracking-wide text-white hover:bg-slate-700"
                >
                  Add Text
                </button>
                <div className="flex items-center gap-1">
                  {shapeOptions.flat().map((shape) => (
                    <button
                      key={shape.value}
                      onClick={() => createShapeItem(shape.value)}
                      className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={createImageItem}
                  className="rounded-full border border-slate-200 px-4 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Add Image
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {sketchLibrary.map((asset) => (
                  <button
                    key={asset.id}
                    onClick={() => createSketchItem(asset.id)}
                    className="flex h-20 w-20 items-center justify-center rounded-lg border border-slate-200 bg-white p-2 transition hover:border-slate-400"
                  >
                    <svg
                      viewBox={asset.viewBox}
                      className="h-full w-full stroke-slate-700"
                      fill="none"
                      strokeWidth={3}
                    >
                      <path d={asset.svgPath} strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                ))}
              </div>

              <div
                ref={canvasRef}
                className="relative aspect-video w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-300 bg-white shadow-lg"
                style={{ background: selectedScene?.background ?? "#ffffff" }}
                onPointerDown={() => {
                  setSelectedItemId(null);
                }}
              >
                {selectedScene?.items.map((item) => {
                  const isSelected = effectiveSelectedItemId === item.id;
                  const progress = selectedScene.duration > 0 ? clamp((playhead - item.appear) / item.duration, 0, 1) : 0;
                  const isVisible = playhead >= item.appear;
                  const baseStyle: CSSProperties = {
                    left: `${item.x}%`,
                    top: `${item.y}%`,
                    width: `${item.width}%`,
                    height: `${item.height}%`,
                    transform: `rotate(${item.rotation}deg)`,
                    opacity: isPlaying ? (isVisible ? Math.min(progress * 1.2, 1) : 0) : 1,
                    transition: isPlaying ? "opacity 180ms ease, transform 280ms ease" : undefined,
                  };

                  if (item.type === "text") {
                    return (
                      <div
                        key={item.id}
                        onPointerDown={(event) => handlePointerDown("move", item, event)}
                        className={`group absolute select-none rounded-xl border border-transparent px-3 py-2 text-left text-slate-900 shadow-sm transition ${
                          isSelected ? "border-slate-500 bg-white/90 shadow" : "bg-white/70"
                        }`}
                        style={{
                          ...baseStyle,
                          display: "flex",
                          alignItems: "center",
                          justifyContent:
                            item.align === "left"
                              ? "flex-start"
                              : item.align === "center"
                              ? "center"
                              : "flex-end",
                        }}
                      >
                        <p
                          className="w-full break-words font-handwriting"
                          style={{ fontSize: `${item.fontSize}px`, color: item.color, textAlign: item.align, lineHeight: 1.2 }}
                        >
                          {item.content}
                        </p>
                        {isSelected && (
                          <div
                            className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize rounded-full border border-slate-500 bg-white shadow"
                            onPointerDown={(event) => handlePointerDown("resize", item, event)}
                          />
                        )}
                      </div>
                    );
                  }

                  if (item.type === "shape") {
                    let shapeContent: ReactNode = null;
                    const stroke = item.color;
                    if (item.variant === "rectangle") {
                      shapeContent = <div className="h-full w-full rounded-lg border-4" style={{ borderColor: stroke }} />;
                    } else if (item.variant === "circle") {
                      shapeContent = <div className="h-full w-full rounded-full border-4" style={{ borderColor: stroke }} />;
                    } else if (item.variant === "triangle") {
                      shapeContent = (
                        <svg viewBox="0 0 100 100" className="h-full w-full" fill="none">
                          <polygon
                            points="10,90 50,10 90,90"
                            stroke={stroke}
                            strokeWidth={item.strokeWidth * 1.4}
                            fill="transparent"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      );
                    } else if (item.variant === "underline") {
                      shapeContent = (
                        <svg viewBox="0 0 120 30" className="h-full w-full" fill="none">
                          <path
                            d="M6 20 C30 28, 90 10, 114 20"
                            stroke={stroke}
                            strokeWidth={item.strokeWidth}
                            strokeLinecap="round"
                          />
                        </svg>
                      );
                    }

                    return (
                      <div
                        key={item.id}
                        onPointerDown={(event) => handlePointerDown("move", item, event)}
                        className={`group absolute select-none rounded-xl border border-transparent transition ${
                          isSelected ? "border-slate-500 bg-white/40" : ""
                        }`}
                        style={baseStyle}
                      >
                        {shapeContent}
                        {isSelected && (
                          <div
                            className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize rounded-full border border-slate-500 bg-white shadow"
                            onPointerDown={(event) => handlePointerDown("resize", item, event)}
                          />
                        )}
                      </div>
                    );
                  }

                  if (item.type === "sketch") {
                    return (
                      <div
                        key={item.id}
                        onPointerDown={(event) => handlePointerDown("move", item, event)}
                        className={`group absolute select-none rounded-xl border border-transparent transition ${
                          isSelected ? "border-slate-500 bg-white/40" : ""
                        }`}
                        style={baseStyle}
                      >
                        <svg viewBox={item.viewBox} className="h-full w-full" fill="none">
                          <path
                            d={item.svgPath}
                            stroke={item.stroke}
                            strokeWidth={item.strokeWidth}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeDasharray={isPlaying && item.animation === "draw" ? 800 : undefined}
                            strokeDashoffset={
                              isPlaying && item.animation === "draw" ? (1 - progress) * 800 : undefined
                            }
                            style={{ transition: isPlaying ? "stroke-dashoffset 420ms ease" : undefined }}
                          />
                        </svg>
                        {isSelected && (
                          <div
                            className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize rounded-full border border-slate-500 bg-white shadow"
                            onPointerDown={(event) => handlePointerDown("resize", item, event)}
                          />
                        )}
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      onPointerDown={(event) => handlePointerDown("move", item, event)}
                      className={`group absolute overflow-hidden rounded-xl border border-transparent transition ${
                        isSelected ? "border-slate-500 shadow" : ""
                      }`}
                      style={{
                        ...baseStyle,
                        borderRadius: `${item.borderRadius}px`,
                      }}
                    >
                      <Image
                        src={item.src}
                        alt={item.name}
                        fill
                        sizes="100vw"
                        unoptimized
                        className={item.fit === "cover" ? "object-cover" : "object-contain"}
                      />
                      {isSelected && (
                        <div
                          className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize rounded-full border border-slate-500 bg-white shadow"
                          onPointerDown={(event) => handlePointerDown("resize", item, event)}
                        />
                      )}
                    </div>
                  );
                })}

                {activeItem && (
                  <div
                    className="pointer-events-none absolute -translate-y-1/2 select-none"
                    style={{
                      left: `${activeItem.x + activeItem.width / 2}%`,
                      top: `${activeItem.y + activeItem.height / 2}%`,
                      transition: "left 200ms ease, top 200ms ease",
                    }}
                  >
                    <Image src="/hand.svg" alt="Drawing hand" width={90} height={90} className="opacity-80" />
                  </div>
                )}
              </div>
            </section>

            <aside className="flex w-72 flex-col border-l border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3">
                <h3 className="text-sm font-semibold text-slate-600">Scene Settings</h3>
              </div>
              {selectedScene && (
                <div className="space-y-4 overflow-y-auto px-4 py-4 text-sm">
                  <div>
                    <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Scene Name</label>
                    <input
                      value={selectedScene.name}
                      onChange={(event) =>
                        setScenes((prev) =>
                          prev.map((scene) =>
                            scene.id === selectedScene.id ? { ...scene, name: event.target.value } : scene,
                          ),
                        )
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Duration (s)</label>
                      <input
                        type="number"
                        min={2}
                        max={60}
                        step={0.5}
                        value={selectedScene.duration}
                        onChange={(event) =>
                          updateScene((scene) => ({
                            ...scene,
                            duration: clamp(Number(event.target.value), 2, 120),
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Background</label>
                      <input
                        type="color"
                        value={selectedScene.background}
                        onChange={(event) =>
                          updateScene((scene) => ({ ...scene, background: event.target.value }))
                        }
                        className="h-10 w-full cursor-pointer rounded-md border border-slate-200"
                      />
                    </div>
                  </div>

                  <div className="pt-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Layer Stack</h4>
                    <div className="mt-2 space-y-2">
                      {selectedScene.items.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setSelectedItemId(item.id)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-sm transition ${
                            effectiveSelectedItemId === item.id ? "border-slate-500 bg-slate-100" : "border-slate-200"
                          }`}
                        >
                          <span className="font-medium">{item.name}</span>
                          <span className="text-xs capitalize text-slate-500">{item.type}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {selectedItem && (
                    <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-semibold text-slate-700">Layer Properties</h4>
                        <button
                          onClick={() => removeItem(selectedItem.id)}
                          className="rounded-full border border-rose-200 px-3 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Delete
                        </button>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Name</label>
                        <input
                          value={selectedItem.name}
                          onChange={(event) =>
                            updateItem(selectedItem.id, (item) => ({ ...item, name: event.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                        />
                      </div>

                      {selectedItem.type === "text" && (
                        <>
                          <div>
                            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Copy</label>
                            <textarea
                              value={selectedItem.content}
                              onChange={(event) =>
                                updateItem<TextItem>(selectedItem.id, (item) => ({
                                  ...item,
                                  content: event.target.value,
                                }))
                              }
                              rows={3}
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Font Size</label>
                              <input
                                type="number"
                                min={14}
                                max={72}
                                value={selectedItem.fontSize}
                                onChange={(event) =>
                                  updateItem<TextItem>(selectedItem.id, (item) => ({
                                    ...item,
                                    fontSize: Number(event.target.value),
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Color</label>
                              <input
                                type="color"
                                value={selectedItem.color}
                                onChange={(event) =>
                                  updateItem<TextItem>(selectedItem.id, (item) => ({
                                    ...item,
                                    color: event.target.value,
                                  }))
                                }
                                className="h-10 w-full cursor-pointer rounded-md border border-slate-200"
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {["left", "center", "right"].map((align) => (
                              <button
                                key={align}
                                onClick={() =>
                                  updateItem<TextItem>(selectedItem.id, (item) => ({
                                    ...item,
                                    align: align as TextItem["align"],
                                  }))
                                }
                                className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium capitalize ${
                                  selectedItem.align === align ? "border-slate-500 bg-white" : "border-slate-200"
                                }`}
                              >
                                {align}
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {selectedItem.type === "shape" && (
                        <>
                          <div>
                            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Stroke</label>
                            <input
                              type="color"
                              value={selectedItem.color}
                              onChange={(event) =>
                                updateItem<ShapeItem>(selectedItem.id, (item) => ({
                                  ...item,
                                  color: event.target.value,
                                }))
                              }
                              className="h-10 w-full cursor-pointer rounded-md border border-slate-200"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Stroke Width</label>
                            <input
                              type="range"
                              min={1}
                              max={12}
                              value={selectedItem.strokeWidth}
                              onChange={(event) =>
                                updateItem<ShapeItem>(selectedItem.id, (item) => ({
                                  ...item,
                                  strokeWidth: Number(event.target.value),
                                }))
                              }
                              className="w-full"
                            />
                          </div>
                        </>
                      )}

                      {selectedItem.type === "sketch" && (
                        <>
                          <div>
                            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Stroke</label>
                            <input
                              type="color"
                              value={selectedItem.stroke}
                              onChange={(event) =>
                                updateItem<SketchItem>(selectedItem.id, (item) => ({
                                  ...item,
                                  stroke: event.target.value,
                                }))
                              }
                              className="h-10 w-full cursor-pointer rounded-md border border-slate-200"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Stroke Width</label>
                            <input
                              type="range"
                              min={1}
                              max={12}
                              value={selectedItem.strokeWidth}
                              onChange={(event) =>
                                updateItem<SketchItem>(selectedItem.id, (item) => ({
                                  ...item,
                                  strokeWidth: Number(event.target.value),
                                }))
                              }
                              className="w-full"
                            />
                          </div>
                        </>
                      )}

                      {selectedItem.type === "image" && (
                        <>
                          <div>
                            <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Image URL</label>
                            <input
                              value={selectedItem.src}
                              onChange={(event) =>
                                updateItem<ImageItem>(selectedItem.id, (item) => ({
                                  ...item,
                                  src: event.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Fit</label>
                              <select
                                value={selectedItem.fit}
                                onChange={(event) =>
                                  updateItem<ImageItem>(selectedItem.id, (item) => ({
                                    ...item,
                                    fit: event.target.value as ImageItem["fit"],
                                  }))
                                }
                                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                              >
                                <option value="contain">Contain</option>
                                <option value="cover">Cover</option>
                              </select>
                            </div>
                            <div>
                              <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Radius</label>
                              <input
                                type="range"
                                min={0}
                                max={40}
                                value={selectedItem.borderRadius}
                                onChange={(event) =>
                                  updateItem<ImageItem>(selectedItem.id, (item) => ({
                                    ...item,
                                    borderRadius: Number(event.target.value),
                                  }))
                                }
                                className="w-full"
                              />
                            </div>
                          </div>
                        </>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Appear (s)</label>
                          <input
                            type="number"
                            min={0}
                            max={selectedScene.duration}
                            step={0.1}
                            value={selectedItem.appear.toFixed(1)}
                            onChange={(event) =>
                              updateItem(selectedItem.id, (item) => ({
                                ...item,
                                appear: clamp(Number(event.target.value), 0, selectedScene.duration),
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Duration (s)</label>
                          <input
                            type="number"
                            min={0.5}
                            max={selectedScene.duration}
                            step={0.1}
                            value={selectedItem.duration.toFixed(1)}
                            onChange={(event) =>
                              updateItem(selectedItem.id, (item) => ({
                                ...item,
                                duration: clamp(Number(event.target.value), 0.5, selectedScene.duration),
                              }))
                            }
                            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-slate-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Animation</label>
                        <div className="flex gap-2">
                          {["draw", "fade", "pop"].map((anim) => (
                            <button
                              key={anim}
                              onClick={() =>
                                updateItem(selectedItem.id, (item) => ({
                                  ...item,
                                  animation: anim as AnimationType,
                                }))
                              }
                              className={`flex-1 rounded-lg border px-2 py-1.5 text-xs font-medium capitalize ${
                                selectedItem.animation === anim ? "border-slate-500 bg-white" : "border-slate-200"
                              }`}
                            >
                              {anim}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Width %</label>
                          <input
                            type="range"
                            min={6}
                            max={100}
                            value={selectedItem.width}
                            onChange={(event) =>
                              updateItem(selectedItem.id, (item) => ({
                                ...item,
                                width: Number(event.target.value),
                              }))
                            }
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Height %</label>
                          <input
                            type="range"
                            min={6}
                            max={100}
                            value={selectedItem.height}
                            onChange={(event) =>
                              updateItem(selectedItem.id, (item) => ({
                                ...item,
                                height: Number(event.target.value),
                              }))
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block text-xs uppercase tracking-wide text-slate-500">Rotation</label>
                        <input
                          type="range"
                          min={-45}
                          max={45}
                          value={selectedItem.rotation}
                          onChange={(event) =>
                            updateItem(selectedItem.id, (item) => ({
                              ...item,
                              rotation: Number(event.target.value),
                            }))
                          }
                          className="w-full"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </div>

          <footer className="border-t border-slate-200 bg-white px-6 py-4">
            {selectedScene && (
              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Timeline ({selectedScene.duration.toFixed(1)}s)</span>
                  <span>{playhead.toFixed(2)}s</span>
                </div>
                <div className="relative h-24 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                  {selectedScene.items.map((item) => (
                    <div
                      key={item.id}
                      className="absolute flex h-8 items-center rounded-full px-3 text-xs font-medium text-white"
                      style={{
                        left: `${(item.appear / selectedScene.duration) * 100}%`,
                        width: `${(item.duration / selectedScene.duration) * 100}%`,
                        backgroundColor: effectiveSelectedItemId === item.id ? "#0f172a" : "#94a3b8",
                        top: `${4 + (selectedScene.items.indexOf(item) % 3) * 26}px`,
                      }}
                    >
                      {item.name}
                    </div>
                  ))}
                  <div
                    className="absolute bottom-0 top-0 w-[2px] bg-slate-800"
                    style={{ left: `${playProgress}%` }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={selectedScene.duration}
                  step={0.05}
                  value={playhead}
                  onChange={(event) => {
                    setPlayhead(Number(event.target.value));
                    setIsPlaying(false);
                  }}
                  className="mt-3 w-full"
                />
              </div>
            )}
          </footer>
        </main>
      </div>
    </div>
  );
}
