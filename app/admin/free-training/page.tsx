"use client";

import * as React from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Clock,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";

interface FreeTrainingVideo {
  id: string;
  title: string;
  description: string | null;
  videoUrl: string;
  thumbnailUrl: string | null;
  duration: string | null;
  position: number;
  isPublished: boolean;
  isIntro: boolean;
}

function SortableVideoRow({
  video,
  index,
  isEditing,
  onEdit,
  onDelete,
  onTogglePublish,
}: {
  video: FreeTrainingVideo;
  index: number;
  isEditing: boolean;
  onEdit: (v: FreeTrainingVideo) => void;
  onDelete: (v: FreeTrainingVideo) => void;
  onTogglePublish: (v: FreeTrainingVideo) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: video.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 20 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between gap-3 p-4 rounded-xl border transition-all ${
        isDragging
          ? "border-primary bg-primary/10 shadow-xl opacity-90"
          : isEditing
          ? "border-primary bg-primary/5"
          : "border-border bg-card hover:border-primary/40"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted cursor-grab active:cursor-grabbing shrink-0"
          title="Drag to reorder"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 text-primary flex items-center justify-center text-xs font-bold shrink-0">
          #{index + 1}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm truncate">
              {video.title}
            </span>
            {video.isIntro && (
              <Badge className="bg-blue-600 text-white text-[10px] px-2 py-0">
                Intro Video
              </Badge>
            )}
            <Badge
              variant={video.isPublished ? "default" : "secondary"}
              className="text-[10px] px-2 py-0"
            >
              {video.isPublished ? "Published" : "Hidden"}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="truncate max-w-[260px]">
              Source: {video.videoUrl}
            </span>
            {video.duration && (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {video.duration}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 cursor-pointer"
          title={video.isPublished ? "Hide video" : "Publish video"}
          onClick={() => onTogglePublish(video)}
        >
          {video.isPublished ? (
            <Eye className="w-4 h-4 text-emerald-500" />
          ) : (
            <EyeOff className="w-4 h-4 text-muted-foreground" />
          )}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 cursor-pointer"
          title="Edit video"
          onClick={() => onEdit(video)}
        >
          <Pencil className="w-4 h-4" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive hover:text-destructive cursor-pointer"
          title="Delete video"
          onClick={() => onDelete(video)}
        >
          <Trash2 className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

export default function AdminFreeTrainingPage() {
  const [enabled, setEnabled] = React.useState(true);
  const [toggling, setToggling] = React.useState(false);

  const [videos, setVideos] = React.useState<FreeTrainingVideo[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Form state
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [title, setTitle] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [videoUrl, setVideoUrl] = React.useState("");
  const [thumbnailUrl, setThumbnailUrl] = React.useState("");
  const [duration, setDuration] = React.useState("");
  const [isPublished, setIsPublished] = React.useState(true);
  const [isIntro, setIsIntro] = React.useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const resetForm = React.useCallback(() => {
    setEditingId(null);
    setTitle("");
    setDescription("");
    setVideoUrl("");
    setThumbnailUrl("");
    setDuration("");
    setIsPublished(true);
    setIsIntro(false);
  }, []);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [settingsRes, videosRes] = await Promise.all([
        fetch("/api/admin/free-training/settings", { cache: "no-store" }),
        fetch("/api/admin/free-training/videos", { cache: "no-store" }),
      ]);
      const settingsData = await settingsRes.json();
      const videosData = await videosRes.json();

      if (settingsRes.ok) {
        setEnabled(Boolean(settingsData.freeTrainingEnabled));
      }
      if (videosRes.ok) {
        setVideos(videosData.videos || []);
      }
    } catch {
      toast.error("Failed to load Free Training settings");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleEnabled = async (next: boolean) => {
    setToggling(true);
    setEnabled(next);
    try {
      const res = await fetch("/api/admin/free-training/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: next }),
      });
      if (!res.ok) {
        setEnabled(!next);
        toast.error("Failed to update navbar visibility");
        return;
      }
      toast.success(
        next
          ? "Free Training is now visible in the website Navbar"
          : "Free Training is now hidden from the website Navbar"
      );
    } catch {
      setEnabled(!next);
      toast.error("Network error");
    } finally {
      setToggling(false);
    }
  };

  const handleEdit = (v: FreeTrainingVideo) => {
    setEditingId(v.id);
    setTitle(v.title);
    setDescription(v.description || "");
    setVideoUrl(v.videoUrl);
    setThumbnailUrl(v.thumbnailUrl || "");
    setDuration(v.duration || "");
    setIsPublished(v.isPublished);
    setIsIntro(v.isIntro);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!title.trim() || !videoUrl.trim()) {
      toast.error("Title and Video ID / URL are required");
      return;
    }

    setSaving(true);
    try {
      const isEdit = Boolean(editingId);
      const res = await fetch("/api/admin/free-training/videos", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: editingId } : {}),
          title: title.trim(),
          description: description.trim(),
          videoUrl: videoUrl.trim(),
          thumbnailUrl: thumbnailUrl.trim(),
          duration: duration.trim(),
          isPublished,
          isIntro,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save video");
        return;
      }

      toast.success(isEdit ? "Video updated!" : "Video added to gallery!");
      resetForm();
      await loadData();
    } catch {
      toast.error("Failed to save video");
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (v: FreeTrainingVideo) => {
    try {
      const res = await fetch("/api/admin/free-training/videos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, isPublished: !v.isPublished }),
      });
      if (!res.ok) {
        toast.error("Failed to update video status");
        return;
      }
      setVideos((prev) =>
        prev.map((item) =>
          item.id === v.id ? { ...item, isPublished: !v.isPublished } : item
        )
      );
      toast.success(!v.isPublished ? "Video published" : "Video hidden");
    } catch {
      toast.error("Network error");
    }
  };

  const handleDelete = async (v: FreeTrainingVideo) => {
    try {
      const res = await fetch(
        `/api/admin/free-training/videos?id=${encodeURIComponent(v.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error("Failed to delete video");
        return;
      }
      toast.success(`Deleted "${v.title}"`);
      if (editingId === v.id) resetForm();
      setVideos((prev) => prev.filter((item) => item.id !== v.id));
    } catch {
      toast.error("Network error");
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = videos.findIndex((v) => v.id === active.id);
    const newIndex = videos.findIndex((v) => v.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(videos, oldIndex, newIndex);
    setVideos(reordered);

    try {
      const res = await fetch("/api/admin/free-training/videos/reorder", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds: reordered.map((v) => v.id) }),
      });
      if (!res.ok) {
        toast.error("Failed to save new order");
        await loadData();
        return;
      }
      toast.success("Video order updated!");
    } catch {
      toast.error("Failed to save new order");
      await loadData();
    }
  };

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
      {/* Header + Navbar Toggle */}
      <Card className="border-primary/30">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-xl">
              <Video className="w-5 h-5 text-primary" />
              Free Training Manager
            </CardTitle>
            <CardDescription>
              Toggle Free Training in the landing page Navbar and manage your
              Free Training video gallery.
            </CardDescription>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-2.5 shrink-0">
            <div className="text-right">
              <p className="text-xs font-semibold">Navbar Visibility</p>
              <p className="text-[11px] text-muted-foreground">
                {enabled ? "Visible on Website" : "Hidden from Website"}
              </p>
            </div>
            <Switch
              checked={enabled}
              disabled={toggling || loading}
              onCheckedChange={handleToggleEnabled}
              className="cursor-pointer"
            />
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add / Edit Video Form */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              {editingId ? (
                <>
                  <Pencil className="w-4 h-4 text-primary" />
                  Edit Video
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-primary" />
                  Add New Video
                </>
              )}
            </CardTitle>
            <CardDescription>
              Paste a Bunny Stream Video ID, YouTube/Vimeo link, or direct MP4
              URL.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="ft-title">Video Title</Label>
                <Input
                  id="ft-title"
                  placeholder="e.g. Why Most Traders Lose & The Mechanical Edge"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ft-video-url">Bunny Video ID or Video URL</Label>
                <Input
                  id="ft-video-url"
                  placeholder="e.g. a1b2c3d4-... or https://..."
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="ft-duration">Duration</Label>
                  <Input
                    id="ft-duration"
                    placeholder="e.g. 14:20"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="ft-thumb">Thumbnail URL (Optional)</Label>
                  <Input
                    id="ft-thumb"
                    placeholder="https://..."
                    value={thumbnailUrl}
                    onChange={(e) => setThumbnailUrl(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ft-desc">Description</Label>
                <Textarea
                  id="ft-desc"
                  rows={3}
                  placeholder="Brief summary of what students will learn..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex items-center gap-2">
                  <Switch
                    id="ft-intro"
                    checked={isIntro}
                    onCheckedChange={setIsIntro}
                    className="cursor-pointer"
                  />
                  <Label htmlFor="ft-intro" className="text-xs cursor-pointer">
                    Set as Intro Video
                  </Label>
                </div>

                <div className="flex items-center gap-2">
                  <Switch
                    id="ft-published"
                    checked={isPublished}
                    onCheckedChange={setIsPublished}
                    className="cursor-pointer"
                  />
                  <Label
                    htmlFor="ft-published"
                    className="text-xs cursor-pointer"
                  >
                    Published
                  </Label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                {editingId && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    className="cursor-pointer"
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                )}
                <Button type="submit" disabled={saving} className="cursor-pointer">
                  {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {editingId ? "Update Video" : "Add Video"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right: Drag & Drop Video Gallery Order */}
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                Video Gallery Sequence
              </CardTitle>
              <CardDescription>
                Drag and drop videos to change the display order in the gallery.
              </CardDescription>
            </div>
            <Badge variant="outline">{videos.length} Videos</Badge>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Loading videos...
              </div>
            ) : videos.length === 0 ? (
              <div className="text-center py-12 text-sm text-muted-foreground border border-dashed rounded-xl">
                No Free Training videos added yet. Use the form on the left to
                add your first video.
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={videos.map((v) => v.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-2.5">
                    {videos.map((video, index) => (
                      <SortableVideoRow
                        key={video.id}
                        video={video}
                        index={index}
                        isEditing={editingId === video.id}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onTogglePublish={handleTogglePublish}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
