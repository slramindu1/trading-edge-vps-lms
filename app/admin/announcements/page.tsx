"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { toast } from "sonner";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  History,
  ImageIcon,
  Loader2,
  Mail,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { AnnouncementEditor } from "./_components/AnnouncementEditor";
import {
  ANNOUNCEMENT_TEMPLATES,
  buildAnnouncementEmail,
  type EmailTemplateId,
} from "@/lib/email-templates/announcement";

type AudienceType = "ALL" | "PAID" | "FREE" | "INDIVIDUAL";

interface RecipientItem {
  id: string;
  name: string;
  email: string;
  studentType: "PAID" | "FREE";
}

interface HistoryRecipient {
  id: string;
  email: string;
  name: string | null;
  studentType: string;
  status: string;
  error: string | null;
  sentAt: string | null;
}

interface AnnouncementHistoryItem {
  id: string;
  templateId?: string;
  subject: string;
  htmlContent: string;
  ctaText: string | null;
  ctaUrl: string | null;
  targetAudience: string;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  status: string;
  createdAt: string;
  recipients: HistoryRecipient[];
}

export default function AdminAnnouncementsPage() {
  // Recipients state
  const [allRecipients, setAllRecipients] = React.useState<RecipientItem[]>([]);
  const [counts, setCounts] = React.useState({ total: 0, paid: 0, free: 0 });
  const [loadingRecipients, setLoadingRecipients] = React.useState(true);
  const [audience, setAudience] = React.useState<AudienceType>("ALL");
  const [selectedEmails, setSelectedEmails] = React.useState<Set<string>>(
    new Set()
  );
  const [recipientSearch, setRecipientSearch] = React.useState("");

  // Composer & Template state (no forced hardcoded CTA button)
  const [templateId, setTemplateId] =
    React.useState<EmailTemplateId>("custom");
  const [subject, setSubject] = React.useState(
    "Important Update from Trading Edge, {{name}}"
  );
  const [htmlContent, setHtmlContent] = React.useState(
    `<p>Hi <strong>{{name}}</strong>,</p><p>Write your announcement message here. Use the <strong>+ Add Button</strong> tool in the toolbar above whenever you want to insert a custom CTA button.</p>`
  );

  // Logos state (strictly from public/announcement_logos/)
  const [availableLogos, setAvailableLogos] = React.useState<
    { name: string; url: string }[]
  >([]);
  const [headerLogoUrl, setHeaderLogoUrl] = React.useState<string>(
    "/announcement_logos/logo_text_white.png"
  );
  const [footerLogoUrl, setFooterLogoUrl] = React.useState<string>("");
  const [uploadingTarget, setUploadingTarget] = React.useState<
    "header" | "footer" | null
  >(null);
  const headerFileInputRef = React.useRef<HTMLInputElement>(null);
  const footerFileInputRef = React.useRef<HTMLInputElement>(null);

  // Test & Send state
  const [testEmail, setTestEmail] = React.useState("");
  const [sendingTest, setSendingTest] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [sendingBulk, setSendingBulk] = React.useState(false);
  const [clearHistoryOpen, setClearHistoryOpen] = React.useState(false);
  const [clearingHistory, setClearingHistory] = React.useState(false);

  // History state
  const [history, setHistory] = React.useState<AnnouncementHistoryItem[]>([]);
  const [loadingHistory, setLoadingHistory] = React.useState(false);
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  const loadRecipients = React.useCallback(async () => {
    setLoadingRecipients(true);
    try {
      const res = await fetch("/api/admin/announcements/recipients", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to load recipients");
        return;
      }
      const list: RecipientItem[] = data.recipients || [];
      setAllRecipients(list);
      setCounts(data.counts || { total: list.length, paid: 0, free: 0 });
      // Default ALL selected
      setSelectedEmails(new Set(list.map((r) => r.email)));
    } catch {
      toast.error("Failed to connect to server");
    } finally {
      setLoadingRecipients(false);
    }
  }, []);

  const loadHistory = React.useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await fetch("/api/admin/announcements/history", {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok) {
        setHistory(data.announcements || []);
      }
    } catch {
      // Ignore silent history fetch issues
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  const loadLogos = React.useCallback(async () => {
    try {
      const res = await fetch("/api/admin/announcements/logos", {
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.logos)) {
        setAvailableLogos(data.logos);
      }
    } catch {
      // Ignore silent logo load failure
    }
  }, []);

  React.useEffect(() => {
    loadRecipients();
    loadHistory();
    loadLogos();
  }, [loadRecipients, loadHistory, loadLogos]);

  React.useEffect(() => {
    if (!confirmOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !sendingBulk) {
        setConfirmOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmOpen, sendingBulk]);

  const handleUploadLogo = async (
    file: File | undefined,
    target: "header" | "footer"
  ) => {
    if (!file) return;
    setUploadingTarget(target);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/admin/announcements/logos", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.logo) {
        toast.error(data.error || "Failed to upload logo");
        return;
      }
      await loadLogos();
      if (target === "header") {
        setHeaderLogoUrl(data.logo.url);
      } else {
        setFooterLogoUrl(data.logo.url);
      }
      toast.success(
        `Uploaded "${data.logo.name}" and selected for ${
          target === "header" ? "Header" : "Footer"
        }`
      );
    } catch {
      toast.error("Failed to upload logo");
    } finally {
      setUploadingTarget(null);
      if (target === "header" && headerFileInputRef.current) {
        headerFileInputRef.current.value = "";
      }
      if (target === "footer" && footerFileInputRef.current) {
        footerFileInputRef.current.value = "";
      }
    }
  };

  const handleAudienceChange = (nextAudience: AudienceType) => {
    setAudience(nextAudience);
    if (nextAudience === "ALL") {
      setSelectedEmails(new Set(allRecipients.map((r) => r.email)));
    } else if (nextAudience === "PAID") {
      setSelectedEmails(
        new Set(
          allRecipients
            .filter((r) => r.studentType === "PAID")
            .map((r) => r.email)
        )
      );
    } else if (nextAudience === "FREE") {
      setSelectedEmails(
        new Set(
          allRecipients
            .filter((r) => r.studentType === "FREE")
            .map((r) => r.email)
        )
      );
    } else {
      setSelectedEmails(new Set());
    }
  };

  const toggleRecipient = (email: string) => {
    setSelectedEmails((prev) => {
      const next = new Set(prev);
      if (next.has(email)) next.delete(email);
      else next.add(email);
      return next;
    });
  };

  const filteredRecipients = React.useMemo(() => {
    const q = recipientSearch.trim().toLowerCase();
    return allRecipients.filter((r) => {
      if (audience === "PAID" && r.studentType !== "PAID") return false;
      if (audience === "FREE" && r.studentType !== "FREE") return false;
      if (!q) return true;
      return (
        r.email.toLowerCase().includes(q) ||
        (r.name || "").toLowerCase().includes(q)
      );
    });
  }, [allRecipients, audience, recipientSearch]);

  const allFilteredSelected =
    filteredRecipients.length > 0 &&
    filteredRecipients.every((r) => selectedEmails.has(r.email));

  const handleToggleFilteredAll = () => {
    setSelectedEmails((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const r of filteredRecipients) next.delete(r.email);
      } else {
        for (const r of filteredRecipients) next.add(r.email);
      }
      return next;
    });
  };

  const selectedRecipientsList = React.useMemo(
    () => allRecipients.filter((r) => selectedEmails.has(r.email)),
    [allRecipients, selectedEmails]
  );

  const sampleRecipientName =
    selectedRecipientsList[0]?.name || "Kasun Perera";
  const sampleRecipientEmail =
    selectedRecipientsList[0]?.email || "kasun@example.com";

  const hasNameVariable = /\{\{\s*name\s*\}\}/i.test(htmlContent);

  const livePreview = React.useMemo(
    () =>
      buildAnnouncementEmail({
        templateId,
        subject: subject || "Announcement Subject",
        htmlContent: htmlContent || "<p>Your message will appear here...</p>",
        recipientName: sampleRecipientName,
        recipientEmail: sampleRecipientEmail,
        headerLogoUrl,
        footerLogoUrl,
      }),
    [
      templateId,
      subject,
      htmlContent,
      sampleRecipientName,
      sampleRecipientEmail,
      headerLogoUrl,
      footerLogoUrl,
    ]
  );

  const selectedTemplateMeta = React.useMemo(
    () =>
      ANNOUNCEMENT_TEMPLATES.find((t) => t.id === templateId) ||
      ANNOUNCEMENT_TEMPLATES[0],
    [templateId]
  );

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingTest) return;
    if (!testEmail.trim()) {
      toast.error("Please enter a test email address");
      return;
    }
    if (!subject.trim() || !htmlContent.trim()) {
      toast.error("Subject and message body are required");
      return;
    }

    setSendingTest(true);
    try {
      const res = await fetch("/api/admin/announcements/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          testEmail: testEmail.trim(),
          templateId,
          subject: subject.trim(),
          htmlContent,
          headerLogoUrl,
          footerLogoUrl,
          sampleName: sampleRecipientName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to send test email");
        return;
      }
      toast.success(data.message || "Test email sent!");
    } catch {
      toast.error("Failed to send test email");
    } finally {
      setSendingTest(false);
    }
  };

  const handleSendBulk = async () => {
    if (sendingBulk) return;
    if (selectedRecipientsList.length === 0) {
      toast.error("Please select at least one recipient");
      return;
    }

    setSendingBulk(true);
    try {
      const res = await fetch("/api/admin/announcements/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId,
          subject: subject.trim(),
          htmlContent,
          headerLogoUrl,
          footerLogoUrl,
          targetAudience: audience,
          recipients: selectedRecipientsList.map((r) => ({
            email: r.email,
            name: r.name,
            studentType: r.studentType,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to send announcement");
        return;
      }

      if (data.sentCount === 0 && data.failedCount > 0) {
        toast.error(
          `Failed to send to all ${data.totalRecipients} students. Check Sent History for details.`
        );
      } else {
        toast.success(
          `Sent to ${data.sentCount} of ${data.totalRecipients} students${
            data.failedCount > 0 ? ` (${data.failedCount} failed)` : ""
          }`
        );
      }
      setConfirmOpen(false);
      await loadHistory();
    } catch {
      toast.error("Error sending announcement");
    } finally {
      setSendingBulk(false);
    }
  };

  const handleClearHistory = async () => {
    if (clearingHistory) return;
    setClearingHistory(true);
    try {
      const res = await fetch("/api/admin/announcements/history", {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to clear sent history");
        return;
      }
      setHistory([]);
      setExpandedId(null);
      setClearHistoryOpen(false);
      toast.success("Sent history cleared");
    } catch {
      toast.error("Failed to clear sent history");
    } finally {
      setClearingHistory(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Announcements</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Send branded email announcements to Paid, Free, or selected
            individual students via Hostinger SMTP.
          </p>
        </div>
      </div>

      <Tabs defaultValue="compose" className="space-y-6">
        <TabsList>
          <TabsTrigger value="compose" className="gap-2 cursor-pointer">
            <Mail className="w-4 h-4" />
            Compose Announcement
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2 cursor-pointer">
            <History className="w-4 h-4" />
            Sent History ({history.length})
          </TabsTrigger>
        </TabsList>

        {/* COMPOSE TAB */}
        <TabsContent value="compose" className="space-y-6">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Audience + Composer */}
            <div className="xl:col-span-7 space-y-6">
              {/* 1. Audience Selector & Interactive Deselect List */}
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="w-4 h-4 text-primary" />
                        Select Recipients
                      </CardTitle>
                      <CardDescription>
                        Choose an audience group, then untick anyone you want to
                        exclude.
                      </CardDescription>
                    </div>
                    <Badge variant="default" className="text-xs font-semibold">
                      Selected: {selectedRecipientsList.length} of{" "}
                      {counts.total} students
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Quick Filter Buttons */}
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={audience === "ALL" ? "default" : "outline"}
                      onClick={() => handleAudienceChange("ALL")}
                      className="cursor-pointer"
                    >
                      All Students ({counts.total})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={audience === "PAID" ? "default" : "outline"}
                      onClick={() => handleAudienceChange("PAID")}
                      className="cursor-pointer"
                    >
                      Paid Students Only ({counts.paid})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={audience === "FREE" ? "default" : "outline"}
                      onClick={() => handleAudienceChange("FREE")}
                      className="cursor-pointer"
                    >
                      Free Students Only ({counts.free})
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={audience === "INDIVIDUAL" ? "default" : "outline"}
                      onClick={() => handleAudienceChange("INDIVIDUAL")}
                      className="cursor-pointer"
                    >
                      Individual / Custom
                    </Button>
                  </div>

                  {/* Search + Select All / Deselect All */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        placeholder="Search student by name or email..."
                        className="pl-9 h-9"
                        value={recipientSearch}
                        onChange={(e) => setRecipientSearch(e.target.value)}
                      />
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleToggleFilteredAll}
                      className="h-9 cursor-pointer shrink-0"
                    >
                      {allFilteredSelected
                        ? "Deselect Filtered"
                        : "Select Filtered"}
                    </Button>
                  </div>

                  {/* Scrollable Recipient List */}
                  <div className="border border-border rounded-lg max-h-60 overflow-y-auto divide-y divide-border">
                    {loadingRecipients ? (
                      <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Loading students...
                      </div>
                    ) : filteredRecipients.length === 0 ? (
                      <div className="text-center py-8 text-sm text-muted-foreground">
                        {!recipientSearch.trim() && audience === "FREE"
                          ? "No free students found."
                          : !recipientSearch.trim() && audience === "PAID"
                          ? "No paid students found."
                          : "No matching students found."}
                      </div>
                    ) : (
                      filteredRecipients.map((r) => {
                        const checked = selectedEmails.has(r.email);
                        return (
                          <label
                            key={r.email}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-muted/40 cursor-pointer transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <Checkbox
                                checked={checked}
                                onCheckedChange={() => toggleRecipient(r.email)}
                                className="cursor-pointer"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-medium truncate">
                                  {r.name || "Unnamed Student"}
                                </p>
                                <p className="text-xs text-muted-foreground truncate">
                                  {r.email}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant={
                                r.studentType === "PAID"
                                  ? "default"
                                  : "secondary"
                              }
                              className="text-[10px] shrink-0"
                            >
                              {r.studentType}
                            </Badge>
                          </label>
                        );
                      })
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* 2. Email Composer & Visual Template Selector */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    Select Email Design &amp; Compose
                  </CardTitle>
                  <CardDescription>
                    Choose a Trading Edge email template below, customize your
                    text, and preview live.
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  {/* Email Design Template <select> Dropdown */}
                  <div className="space-y-1.5 rounded-lg border border-primary/25 bg-primary/5 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label
                        htmlFor="ann-template-select"
                        className="text-xs font-semibold uppercase tracking-wider text-primary"
                      >
                        Email Design Template
                      </Label>
                      <Badge variant="outline" className="text-[10px]">
                        {selectedTemplateMeta.badge}
                      </Badge>
                    </div>
                    <Select
                      value={templateId}
                      onValueChange={(val) =>
                        setTemplateId(val as EmailTemplateId)
                      }
                    >
                      <SelectTrigger
                        id="ann-template-select"
                        className="w-full h-10 bg-background cursor-pointer font-medium"
                      >
                        <SelectValue placeholder="Select Email Design" />
                      </SelectTrigger>
                      <SelectContent>
                        {ANNOUNCEMENT_TEMPLATES.map((tmpl) => (
                          <SelectItem
                            key={tmpl.id}
                            value={tmpl.id}
                            className="cursor-pointer"
                          >
                            {tmpl.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-muted-foreground pt-0.5">
                      {selectedTemplateMeta.description}
                    </p>
                  </div>
                  {/* Compact Header & Footer Logo Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-primary" />
                        Header Logo
                      </Label>
                      <div className="flex items-center gap-2">
                        <Select
                          value={headerLogoUrl || "__none__"}
                          onValueChange={(val) =>
                            setHeaderLogoUrl(val === "__none__" ? "" : val)
                          }
                        >
                          <SelectTrigger className="h-9 flex-1 cursor-pointer text-xs">
                            <SelectValue placeholder="Select header logo" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__" className="cursor-pointer">
                              No Header Logo
                            </SelectItem>
                            {availableLogos.map((logo) => (
                              <SelectItem
                                key={logo.url}
                                value={logo.url}
                                className="cursor-pointer"
                              >
                                {logo.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <input
                          ref={headerFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadLogo(e.target.files?.[0], "header")
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={uploadingTarget === "header"}
                          onClick={() => headerFileInputRef.current?.click()}
                          className="h-9 px-3 text-xs gap-1.5 cursor-pointer shrink-0"
                        >
                          {uploadingTarget === "header" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          Upload Logo
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5 text-primary" />
                        Footer Logo
                      </Label>
                      <div className="flex items-center gap-2">
                        <Select
                          value={footerLogoUrl || "__none__"}
                          onValueChange={(val) =>
                            setFooterLogoUrl(val === "__none__" ? "" : val)
                          }
                        >
                          <SelectTrigger className="h-9 flex-1 cursor-pointer text-xs">
                            <SelectValue placeholder="Select footer logo" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__" className="cursor-pointer">
                              No Footer Logo
                            </SelectItem>
                            {availableLogos.map((logo) => (
                              <SelectItem
                                key={logo.url}
                                value={logo.url}
                                className="cursor-pointer"
                              >
                                {logo.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <input
                          ref={footerFileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                          onChange={(e) =>
                            handleUploadLogo(e.target.files?.[0], "footer")
                          }
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={uploadingTarget === "footer"}
                          onClick={() => footerFileInputRef.current?.click()}
                          className="h-9 px-3 text-xs gap-1.5 cursor-pointer shrink-0"
                        >
                          {uploadingTarget === "footer" ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Upload className="w-3.5 h-3.5" />
                          )}
                          Upload Logo
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="ann-subject">Email Subject</Label>
                      <button
                        type="button"
                        onClick={() =>
                          setSubject((prev) =>
                            prev ? `${prev} {{name}}` : "{{name}}"
                          )
                        }
                        className="text-xs text-primary hover:underline cursor-pointer"
                      >
                        + Insert {"{{name}}"}
                      </button>
                    </div>
                    <Input
                      id="ann-subject"
                      placeholder="Enter email subject..."
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label>Message Body</Label>
                    <AnnouncementEditor
                      value={htmlContent}
                      onChange={setHtmlContent}
                    />
                    {!hasNameVariable && (
                      <p className="text-xs text-amber-500/90 pt-0.5">
                        Tip: Click <strong>+ Student Name</strong> if you want
                        each student to receive their own name in the greeting.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* RIGHT COLUMN: Live Preview + Test Send + Bulk Send */}
            <div className="xl:col-span-5 space-y-6">
              {/* Live Email Preview */}
              <Card className="overflow-hidden">
                <CardHeader className="pb-3 border-b border-border">
                  <div className="flex items-center justify-between gap-2">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Eye className="w-4 h-4 text-primary" />
                      Live Email Preview
                    </CardTitle>
                    <Badge variant="outline" className="text-[11px]">
                      Previewing as: {sampleRecipientName}
                    </Badge>
                  </div>
                  <CardDescription className="truncate">
                    Subject: {livePreview.subject}
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-0 bg-slate-100">
                  <iframe
                    title="Announcement Email Preview"
                    srcDoc={livePreview.html}
                    className="w-full h-[520px] border-0 bg-slate-100"
                  />
                </CardContent>
              </Card>

              {/* Send Test Email */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold">
                    Send Test Email
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Verify how this looks in your Gmail/Outlook inbox before
                    sending to students.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSendTest} className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="your-email@gmail.com"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      className="h-9"
                    />
                    <Button
                      type="submit"
                      variant="outline"
                      disabled={sendingTest}
                      className="h-9 cursor-pointer shrink-0"
                    >
                      {sendingTest && (
                        <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                      )}
                      Send Test
                    </Button>
                  </form>
                </CardContent>
              </Card>

              {/* Send Bulk Announcement Action */}
              <Card className="border-primary/40 bg-primary/5">
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-primary" />
                      Ready to Send?
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {selectedRecipientsList.length} selected{" "}
                      {selectedRecipientsList.length === 1
                        ? "recipient"
                        : "recipients"}{" "}
                      will receive this email individually.
                    </p>
                  </div>
                  <Button
                    type="button"
                    disabled={
                      selectedRecipientsList.length === 0 ||
                      !subject.trim() ||
                      !htmlContent.trim()
                    }
                    onClick={() => setConfirmOpen(true)}
                    className="gap-2 cursor-pointer shrink-0"
                  >
                    <Send className="w-4 h-4" />
                    Send Announcement
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* SENT HISTORY TAB */}
        <TabsContent value="history" className="space-y-4">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Loading announcement history...
            </div>
          ) : history.length === 0 ? (
            <Card className="p-12 text-center border-dashed">
              <History className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <h2 className="text-lg font-semibold">
                No Announcements Sent Yet
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                Your sent email announcements and delivery logs will appear
                here.
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-muted-foreground">
                  Showing {history.length}{" "}
                  {history.length === 1 ? "announcement" : "announcements"}
                </p>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setClearHistoryOpen(true)}
                  className="gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Clear History
                </Button>
              </div>
              {history.map((item) => {
                const isExpanded = expandedId === item.id;
                return (
                  <Card key={item.id} className="overflow-hidden">
                    <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold text-base truncate">
                            {item.subject}
                          </h3>
                          <Badge
                            variant={
                              item.status === "SENT"
                                ? "default"
                                : item.status === "PARTIAL"
                                ? "secondary"
                                : "destructive"
                            }
                          >
                            {item.status}
                          </Badge>
                          <Badge variant="outline">
                            Target: {item.targetAudience}
                          </Badge>
                          {item.templateId && (
                            <Badge variant="secondary" className="text-[10px]">
                              {ANNOUNCEMENT_TEMPLATES.find(
                                (t) => t.id === item.templateId
                              )?.name || item.templateId}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Sent {new Date(item.createdAt).toLocaleString()} •{" "}
                          {item.sentCount} delivered, {item.failedCount} failed
                          (of {item.totalRecipients})
                        </p>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setExpandedId(isExpanded ? null : item.id)
                        }
                        className="gap-1.5 cursor-pointer shrink-0"
                      >
                        {isExpanded ? (
                          <>
                            Hide Recipients
                            <ChevronUp className="w-4 h-4" />
                          </>
                        ) : (
                          <>
                            View Recipients ({item.recipients.length})
                            <ChevronDown className="w-4 h-4" />
                          </>
                        )}
                      </Button>
                    </div>

                    {isExpanded && (
                      <div className="border-t border-border bg-muted/20 p-4 max-h-72 overflow-y-auto">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {item.recipients.map((rec) => (
                            <div
                              key={rec.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-border bg-card text-xs"
                            >
                              <div className="min-w-0">
                                <p className="font-medium truncate">
                                  {rec.name || rec.email}
                                </p>
                                <p className="text-muted-foreground truncate">
                                  {rec.email}
                                </p>
                                {rec.error && (
                                  <p className="text-destructive truncate mt-0.5">
                                    {rec.error}
                                  </p>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <Badge
                                  variant={
                                    rec.studentType === "PAID"
                                      ? "default"
                                      : "secondary"
                                  }
                                  className="text-[10px]"
                                >
                                  {rec.studentType}
                                </Badge>
                                {rec.status === "SENT" ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-destructive" />
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Bulk Send Confirmation Modal */}
      {confirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-bulk-title"
          onClick={() => {
            if (!sendingBulk) setConfirmOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-150"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg rounded-2xl border border-white/10 bg-[#111418] p-6 shadow-2xl animate-in zoom-in-95 fade-in duration-150 space-y-5"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <h2
                  id="confirm-bulk-title"
                  className="text-lg font-semibold text-white tracking-tight"
                >
                  Confirm Bulk Announcement
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 font-medium text-zinc-200">
                    {selectedTemplateMeta.name}
                  </span>
                  <span>&bull;</span>
                  <span>
                    {selectedRecipientsList.length}{" "}
                    {selectedRecipientsList.length === 1
                      ? "recipient"
                      : "recipients"}{" "}
                    selected
                  </span>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close confirmation dialog"
                disabled={sendingBulk}
                onClick={() => setConfirmOpen(false)}
                className="rounded-lg p-1.5 text-zinc-400 transition-colors hover:bg-white/10 hover:text-white disabled:pointer-events-none disabled:opacity-40 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary Block */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] divide-y divide-white/10">
              <div className="flex items-start justify-between gap-4 px-4 py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400 shrink-0 pt-0.5">
                  Subject
                </span>
                <span className="text-sm font-medium text-zinc-100 text-right break-words">
                  {subject}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="text-xs font-medium uppercase tracking-wider text-zinc-400">
                  Recipients
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/15 border border-blue-400/30 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                  <Users className="w-3.5 h-3.5" />
                  {selectedRecipientsList.length}{" "}
                  {selectedRecipientsList.length === 1 ? "student" : "students"}
                </span>
              </div>
            </div>

            {/* Delivery Note Box */}
            <div className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs leading-relaxed text-zinc-300">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p>
                Emails are delivered individually via pooled Hostinger SMTP with
                safe throttling so recipients never see each other&apos;s email
                addresses.
              </p>
            </div>

            {/* Action Footer */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={sendingBulk}
                onClick={() => setConfirmOpen(false)}
                className="border-white/15 bg-transparent text-zinc-200 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={sendingBulk}
                onClick={handleSendBulk}
                className="gap-2 bg-blue-600 text-white hover:bg-blue-500 font-medium shadow-sm cursor-pointer"
              >
                {sendingBulk ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Confirm &amp; Send Now
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* CLEAR HISTORY CONFIRMATION DIALOG */}
      <Dialog open={clearHistoryOpen} onOpenChange={setClearHistoryOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Clear Sent History?</DialogTitle>
            <DialogDescription>
              This will permanently delete all{" "}
              <strong className="text-foreground">{history.length}</strong>{" "}
              sent announcement logs and recipient delivery records. This action
              cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={clearingHistory}
              onClick={() => setClearHistoryOpen(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={clearingHistory}
              onClick={handleClearHistory}
              className="gap-2 cursor-pointer"
            >
              {clearingHistory ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Clearing...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Yes, Clear History
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
