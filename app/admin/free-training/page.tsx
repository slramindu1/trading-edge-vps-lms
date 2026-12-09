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
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Uploader from "@/components/file-uploader/Uploader";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  Ban,
  BarChart3,
  CalendarDays,
  Clock,
  Download,
  Eye,
  EyeOff,
  Film,
  Globe,
  GripVertical,
  Loader2,
  Mail,
  MoreVertical,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Video,
} from "lucide-react";

interface FreeTrainingLead {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isBlocked: boolean;
  requiresReverify: boolean;
  createdAt: string;
}

interface AnalyticsStats {
  totalRequests: number;
  uniqueEmails: number;
  last7DaysSignups: number;
  todaySignups: number;
}

const signupsChartConfig = {
  signups: {
    label: "Signups",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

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

type VideoSourceType = "bunny" | "youtube" | "drive" | "vimeo" | "direct";

const VIDEO_SOURCE_OPTIONS: {
  value: VideoSourceType;
  label: string;
  inputLabel: string;
  placeholder: string;
}[] = [
  {
    value: "bunny",
    label: "Bunny Stream",
    inputLabel: "Bunny Video ID or Embed URL",
    placeholder: "e.g. a1b2c3d4-... or https://iframe.mediadelivery.net/...",
  },
  {
    value: "youtube",
    label: "YouTube",
    inputLabel: "YouTube Video URL",
    placeholder: "e.g. https://www.youtube.com/watch?v=...",
  },
  {
    value: "drive",
    label: "Google Drive",
    inputLabel: "Google Drive Video Link",
    placeholder: "e.g. https://drive.google.com/file/d/.../view",
  },
  {
    value: "vimeo",
    label: "Vimeo",
    inputLabel: "Vimeo Video URL",
    placeholder: "e.g. https://vimeo.com/...",
  },
  {
    value: "direct",
    label: "Direct MP4 / Custom URL",
    inputLabel: "Direct Video URL",
    placeholder: "e.g. https://cdn.example.com/video.mp4",
  },
];

function detectVideoSource(url: string): VideoSourceType {
  const lower = url.toLowerCase();
  if (lower.includes("youtube.com") || lower.includes("youtu.be")) return "youtube";
  if (lower.includes("drive.google.com")) return "drive";
  if (lower.includes("vimeo.com")) return "vimeo";
  if (/^https?:\/\//i.test(url) && !lower.includes("mediadelivery.net")) {
    return "direct";
  }
  return "bunny";
}

function SortableVideoCard({
  video,
  index,
  dragDisabled,
  onEdit,
  onDelete,
  onTogglePublish,
  onSetIntro,
}: {
  video: FreeTrainingVideo;
  index: number;
  dragDisabled: boolean;
  onEdit: (v: FreeTrainingVideo) => void;
  onDelete: (v: FreeTrainingVideo) => void;
  onTogglePublish: (v: FreeTrainingVideo) => void;
  onSetIntro: (v: FreeTrainingVideo) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: video.id, disabled: dragDisabled });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 30 : undefined,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className={`group relative py-0 gap-0 overflow-hidden transition-all ${
        isDragging ? "ring-2 ring-primary shadow-2xl opacity-90" : "hover:border-primary/40"
      }`}
    >
      {/* Top-left Drag Handle & Order Badge */}
      <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
        {!dragDisabled && (
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="h-7 w-7 rounded-md bg-background/85 backdrop-blur-sm border border-border flex items-center justify-center text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="w-4 h-4" />
          </button>
        )}
        <span className="px-2 py-0.5 rounded-md bg-background/85 backdrop-blur-sm border border-border text-xs font-bold">
          #{index + 1}
        </span>
      </div>

      {/* Top-right Dropdown Actions (matching AdminCourseCard) */}
      <div className="absolute top-2.5 right-2.5 z-10">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="secondary"
              size="icon"
              className="h-8 w-8 bg-background/85 backdrop-blur-sm hover:bg-muted cursor-pointer"
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem
              onClick={() => onEdit(video)}
              className="cursor-pointer"
            >
              <Pencil className="size-4 mr-2" />
              Edit Video
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onTogglePublish(video)}
              className="cursor-pointer"
            >
              {video.isPublished ? (
                <>
                  <EyeOff className="size-4 mr-2" />
                  Hide from Gallery
                </>
              ) : (
                <>
                  <Eye className="size-4 mr-2" />
                  Publish to Gallery
                </>
              )}
            </DropdownMenuItem>
            {!video.isIntro && (
              <DropdownMenuItem
                onClick={() => onSetIntro(video)}
                className="cursor-pointer"
              >
                <Sparkles className="size-4 mr-2" />
                Set as Intro Video
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(video)}
              className="text-destructive focus:text-destructive cursor-pointer"
            >
              <Trash2 className="size-4 mr-2" />
              Delete Video
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* 16:9 Thumbnail / Preview Area */}
      <div className="relative aspect-video w-full bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950/60 flex items-center justify-center overflow-hidden border-b border-border">
        {video.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={video.thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-11 h-11 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary">
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </div>
        )}

        {video.duration && (
          <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded bg-black/75 text-white text-[11px] font-medium flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {video.duration}
          </span>
        )}
      </div>

      {/* Card Content */}
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {video.isIntro && (
            <Badge className="bg-blue-600 text-white text-[10px]">
              Intro Video
            </Badge>
          )}
          <Badge
            variant={video.isPublished ? "default" : "secondary"}
            className="text-[10px]"
          >
            {video.isPublished ? "Published" : "Hidden"}
          </Badge>
        </div>

        <div className="space-y-1">
          <h3 className="font-semibold text-base line-clamp-1">
            {video.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 min-h-[32px]">
            {video.description || `Source: ${video.videoUrl}`}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onEdit(video)}
          className="w-full cursor-pointer"
        >
          <Pencil className="w-3.5 h-3.5 mr-1.5" />
          Edit Video
        </Button>
      </CardContent>
    </Card>
  );
}

export default function AdminFreeTrainingPage() {
  const [enabled, setEnabled] = React.useState(true);
  const [toggling, setToggling] = React.useState(false);

  const [videos, setVideos] = React.useState<FreeTrainingVideo[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  // Filter / search state
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | "published" | "hidden">("all");

  // Analytics & Email Leads state
  const [analyticsStats, setAnalyticsStats] = React.useState<AnalyticsStats>({
    totalRequests: 0,
    uniqueEmails: 0,
    last7DaysSignups: 0,
    todaySignups: 0,
  });
  const [chartData, setChartData] = React.useState<
    { date: string; signups: number }[]
  >([]);
  const [leads, setLeads] = React.useState<FreeTrainingLead[]>([]);
  const [leadSearch, setLeadSearch] = React.useState("");

  // Modal state
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [videoSource, setVideoSource] = React.useState<VideoSourceType>("bunny");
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
    setVideoSource("bunny");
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
      const [settingsRes, videosRes, analyticsRes] = await Promise.all([
        fetch("/api/admin/free-training/settings", { cache: "no-store" }),
        fetch("/api/admin/free-training/videos", { cache: "no-store" }),
        fetch("/api/admin/free-training/analytics", { cache: "no-store" }),
      ]);
      const settingsData = await settingsRes.json();
      const videosData = await videosRes.json();
      const analyticsData = await analyticsRes.json();

      if (settingsRes.ok) {
        setEnabled(Boolean(settingsData.freeTrainingEnabled));
      }
      if (videosRes.ok) {
        setVideos(videosData.videos || []);
      }
      if (analyticsRes.ok) {
        if (analyticsData.stats) setAnalyticsStats(analyticsData.stats);
        setChartData(analyticsData.chartData || []);
        setLeads(analyticsData.leads || []);
      }
    } catch {
      toast.error("Failed to load Free Training data");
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

  const handleOpenAdd = () => {
    resetForm();
    setModalOpen(true);
  };

  const handleEdit = (v: FreeTrainingVideo) => {
    setEditingId(v.id);
    setVideoSource(detectVideoSource(v.videoUrl));
    setTitle(v.title);
    setDescription(v.description || "");
    setVideoUrl(v.videoUrl);
    setThumbnailUrl(v.thumbnailUrl || "");
    setDuration(v.duration || "");
    setIsPublished(v.isPublished);
    setIsIntro(v.isIntro);
    setModalOpen(true);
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

      toast.success(isEdit ? "Video updated!" : "Video added!");
      setModalOpen(false);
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

  const handleSetIntro = async (v: FreeTrainingVideo) => {
    try {
      const res = await fetch("/api/admin/free-training/videos", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, isIntro: true }),
      });
      if (!res.ok) {
        toast.error("Failed to set intro video");
        return;
      }
      setVideos((prev) =>
        prev.map((item) => ({ ...item, isIntro: item.id === v.id }))
      );
      toast.success(`"${v.title}" set as Intro Video`);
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

  const publishedCount = videos.filter((v) => v.isPublished).length;
  const introVideo = videos.find((v) => v.isIntro);
  const isFiltered = searchQuery.trim() !== "" || statusFilter !== "all";

  const filteredVideos = videos.filter((v) => {
    const matchesSearch =
      !searchQuery.trim() ||
      v.title.toLowerCase().includes(searchQuery.trim().toLowerCase());
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "published" && v.isPublished) ||
      (statusFilter === "hidden" && !v.isPublished);
    return matchesSearch && matchesStatus;
  });

  const filteredLeads = leads.filter((lead) => {
    const q = leadSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      lead.email.toLowerCase().includes(q) ||
      (lead.firstName || "").toLowerCase().includes(q) ||
      (lead.lastName || "").toLowerCase().includes(q)
    );
  });

  const handleExportCsv = () => {
    if (filteredLeads.length === 0) {
      toast.error("No leads to export");
      return;
    }
    const header = ["First Name", "Last Name", "Email", "Requested At"];
    const rows = filteredLeads.map((l) => [
      `"${(l.firstName || "").replace(/"/g, '""')}"`,
      `"${(l.lastName || "").replace(/"/g, '""')}"`,
      `"${l.email.replace(/"/g, '""')}"`,
      `"${new Date(l.createdAt).toISOString()}"`,
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `free-training-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLeadAction = async (
    lead: FreeTrainingLead,
    action: "block" | "unblock" | "reverify"
  ) => {
    try {
      const res = await fetch("/api/admin/free-training/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: lead.id, action }),
      });
      if (!res.ok) {
        toast.error("Failed to update user");
        return;
      }
      setLeads((prev) =>
        prev.map((item) => {
          if (item.email.toLowerCase() !== lead.email.toLowerCase()) return item;
          if (action === "block") return { ...item, isBlocked: true };
          if (action === "unblock") return { ...item, isBlocked: false };
          return { ...item, requiresReverify: true };
        })
      );
      if (action === "block") toast.success(`Blocked ${lead.email}`);
      else if (action === "unblock") toast.success(`Unblocked ${lead.email}`);
      else toast.success(`${lead.email} must re-verify before entering`);
    } catch {
      toast.error("Network error");
    }
  };

  const handleDeleteLead = async (lead: FreeTrainingLead) => {
    try {
      const res = await fetch(
        `/api/admin/free-training/leads?id=${encodeURIComponent(lead.id)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        toast.error("Failed to delete user");
        return;
      }
      toast.success(`Deleted ${lead.email}`);
      await loadData();
    } catch {
      toast.error("Network error");
    }
  };

  return (
    <div className="flex flex-col gap-6 py-4 md:py-6">
      {/* Page Header (matching Dashboard / Students / Topics) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Free Training</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Control landing page Navbar visibility and manage Free Training
            video gallery order.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2">
            <Globe className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs font-medium">
              Navbar: {enabled ? "ON" : "OFF"}
            </span>
            <Switch
              checked={enabled}
              disabled={toggling || loading}
              onCheckedChange={handleToggleEnabled}
              className="cursor-pointer"
            />
          </div>

          <Button onClick={handleOpenAdd} className="gap-2 cursor-pointer">
            <Plus className="h-4 w-4" />
            Add Video
          </Button>
        </div>
      </div>

      <Tabs defaultValue="videos" className="space-y-6">
        <TabsList>
          <TabsTrigger value="videos" className="gap-2 cursor-pointer">
            <Video className="w-4 h-4" />
            Video Gallery
          </TabsTrigger>
          <TabsTrigger value="analytics" className="gap-2 cursor-pointer">
            <BarChart3 className="w-4 h-4" />
            Analytics &amp; Email Leads ({analyticsStats.uniqueEmails})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="videos" className="space-y-6">
          {/* Stats Row (matching SectionCards / UserStats) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Total Videos
              </span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">{videos.length}</span>
                <Film className="w-4 h-4 text-muted-foreground" />
              </div>
            </Card>

            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Published
              </span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">{publishedCount}</span>
                <Eye className="w-4 h-4 text-emerald-500" />
              </div>
            </Card>

            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Intro Video
              </span>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold truncate">
                  {introVideo ? introVideo.title : "Not Set"}
                </span>
                <Sparkles className="w-4 h-4 text-blue-500 shrink-0" />
              </div>
            </Card>

            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Navbar Menu Status
              </span>
              <div className="flex items-center justify-between">
                <Badge variant={enabled ? "default" : "secondary"}>
                  {enabled ? "Visible" : "Hidden"}
                </Badge>
                <Video className="w-4 h-4 text-muted-foreground" />
              </div>
            </Card>
          </div>

          {/* Search & Filter Bar (matching Students page) */}
          <Card className="p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search videos by title..."
                  className="pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                  Status:
                </span>
                <div className="flex gap-1">
                  {(["all", "published", "hidden"] as const).map((status) => (
                    <Button
                      key={status}
                      variant={statusFilter === status ? "default" : "outline"}
                      size="sm"
                      onClick={() => setStatusFilter(status)}
                      className="capitalize text-xs h-8 px-3 cursor-pointer"
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* Video Gallery Grid with Drag & Drop */}
          {loading ? (
            <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Loading Free Training videos...
            </div>
          ) : filteredVideos.length === 0 ? (
            <Card className="p-12 text-center border-dashed">
              <Video className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <h2 className="text-lg font-semibold">
                {videos.length === 0 ? "No Videos Added Yet" : "No Matching Videos"}
              </h2>
              <p className="text-sm text-muted-foreground mt-1 mb-4">
                {videos.length === 0
                  ? "Add your first Free Training video to populate the gallery."
                  : "Try clearing your search or status filter."}
              </p>
              {videos.length === 0 && (
                <Button onClick={handleOpenAdd} className="cursor-pointer">
                  <Plus className="w-4 h-4 mr-1.5" />
                  Add Video
                </Button>
              )}
            </Card>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={filteredVideos.map((v) => v.id)}
                strategy={rectSortingStrategy}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredVideos.map((video, index) => (
                    <SortableVideoCard
                      key={video.id}
                      video={video}
                      index={index}
                      dragDisabled={isFiltered}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onTogglePublish={handleTogglePublish}
                      onSetIntro={handleSetIntro}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          )}
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {/* Analytics Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Total Access Requests
              </span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {analyticsStats.totalRequests}
                </span>
                <Mail className="w-4 h-4 text-primary" />
              </div>
            </Card>

            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Unique Emails
              </span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {analyticsStats.uniqueEmails}
                </span>
                <Users className="w-4 h-4 text-emerald-500" />
              </div>
            </Card>

            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Last 7 Days
              </span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {analyticsStats.last7DaysSignups}
                </span>
                <CalendarDays className="w-4 h-4 text-blue-500" />
              </div>
            </Card>

            <Card className="p-4 flex flex-col justify-between gap-1">
              <span className="text-xs text-muted-foreground font-medium">
                Today&apos;s Signups
              </span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-bold">
                  {analyticsStats.todaySignups}
                </span>
                <Sparkles className="w-4 h-4 text-amber-500" />
              </div>
            </Card>
          </div>

          {/* 30-Day Signups Bar Chart (matching Dashboard ChartAreaInteractive) */}
          <Card className="@container/card">
            <CardHeader>
              <CardTitle>Free Training Signups</CardTitle>
              <CardDescription>
                Daily email access requests for the last 30 days
              </CardDescription>
            </CardHeader>
            <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
              <ChartContainer
                config={signupsChartConfig}
                className="aspect-auto h-[260px] w-full"
              >
                <BarChart data={chartData} margin={{ left: 12, right: 12 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="date"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    interval="preserveStartEnd"
                    tickFormatter={(value) => {
                      const date = new Date(value);
                      return date.toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                      });
                    }}
                  />
                  <ChartTooltip
                    content={
                      <ChartTooltipContent
                        className="w-[150px]"
                        labelFormatter={(value) =>
                          new Date(value).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })
                        }
                      />
                    }
                  />
                  <Bar dataKey="signups" fill="var(--color-signups)" radius={4} />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>

          {/* Email & Name Leads Table */}
          <Card className="p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">
                  Submitted Names &amp; Emails
                </h2>
                <p className="text-xs text-muted-foreground">
                  Every user who requested Free Training access via email
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search name or email..."
                    className="pl-9 h-9"
                    value={leadSearch}
                    onChange={(e) => setLeadSearch(e.target.value)}
                  />
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  className="gap-1.5 h-9 cursor-pointer shrink-0"
                >
                  <Download className="w-4 h-4" />
                  Export CSV
                </Button>
              </div>
            </div>

            <div className="rounded-md border border-border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>First Name</TableHead>
                    <TableHead>Last Name</TableHead>
                    <TableHead>Email Address</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Requested At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLeads.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center py-8 text-sm text-muted-foreground"
                      >
                        No email signups found yet.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredLeads.map((lead, idx) => (
                      <TableRow key={lead.id}>
                        <TableCell className="text-xs text-muted-foreground">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-medium">
                          {lead.firstName || "—"}
                        </TableCell>
                        <TableCell className="font-medium">
                          {lead.lastName || "—"}
                        </TableCell>
                        <TableCell>{lead.email}</TableCell>
                        <TableCell>
                          {lead.isBlocked ? (
                            <Badge variant="destructive">Blocked</Badge>
                          ) : lead.requiresReverify ? (
                            <Badge variant="secondary">Re-verify</Badge>
                          ) : (
                            <Badge variant="default">Active</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(lead.createdAt).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleLeadAction(lead, "reverify")}
                              title="Force user to re-verify email"
                              className="h-7 px-2 text-xs gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Re-verify
                            </Button>
                            <Button
                              type="button"
                              variant={lead.isBlocked ? "outline" : "secondary"}
                              size="sm"
                              onClick={() =>
                                handleLeadAction(
                                  lead,
                                  lead.isBlocked ? "unblock" : "block"
                                )
                              }
                              title={
                                lead.isBlocked ? "Unblock user" : "Block user"
                              }
                              className="h-7 px-2 text-xs gap-1 cursor-pointer"
                            >
                              {lead.isBlocked ? (
                                <>
                                  <ShieldCheck className="w-3 h-3 text-emerald-500" />
                                  Unblock
                                </>
                              ) : (
                                <>
                                  <Ban className="w-3 h-3 text-amber-500" />
                                  Block
                                </>
                              )}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteLead(lead)}
                              title="Delete user"
                              className="h-7 w-7 text-destructive hover:text-destructive cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add / Edit Video Modal */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit Free Training Video" : "Add Free Training Video"}
            </DialogTitle>
            <DialogDescription>
              Choose your video platform (Bunny, YouTube, Google Drive, Vimeo,
              or Direct URL) and upload a thumbnail.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 pt-2">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Video Source</Label>
                <Select
                  value={videoSource}
                  onValueChange={(val: VideoSourceType) => setVideoSource(val)}
                >
                  <SelectTrigger className="w-full cursor-pointer">
                    <SelectValue placeholder="Select Video Source" />
                  </SelectTrigger>
                  <SelectContent>
                    {VIDEO_SOURCE_OPTIONS.map((opt) => (
                      <SelectItem
                        key={opt.value}
                        value={opt.value}
                        className="cursor-pointer"
                      >
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="ft-duration">Duration</Label>
                <Input
                  id="ft-duration"
                  placeholder="e.g. 14:20"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ft-video-url">
                {
                  VIDEO_SOURCE_OPTIONS.find((o) => o.value === videoSource)
                    ?.inputLabel
                }
              </Label>
              <Input
                id="ft-video-url"
                placeholder={
                  VIDEO_SOURCE_OPTIONS.find((o) => o.value === videoSource)
                    ?.placeholder
                }
                value={videoUrl}
                onChange={(e) => setVideoUrl(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Thumbnail</Label>
              <Uploader
                key={editingId || "new-video"}
                onFileUpload={(url) => setThumbnailUrl(url)}
                defaultValue={thumbnailUrl || undefined}
              />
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
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer"
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="cursor-pointer">
                {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {editingId ? "Update Video" : "Add Video"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
