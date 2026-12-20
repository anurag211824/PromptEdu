"use client";
import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LANGUAGES, LEVELS, MAX_GOAL_LENGTH } from "@/lib/preferences";
import Section from "./Section";

function PreferencesForm({ initial }) {
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [saving, setSaving] = useState(false);

  const change = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const isDirty = ["goal", "level", "language"].some((key) => form[key] !== saved[key]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const response = await fetch("/api/profile/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.error);
      setForm(result.data);
      setSaved(result.data);
      toast.success("Preferences saved. New courses will use them.");
    } catch (error) {
      console.error("Could not save preferences:", error);
      toast.error("Could not save your preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section
      title="Learning preferences"
      description="Used for the courses you create from now on. Existing courses don't change."
    >
      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="goal">Why are you learning?</Label>
          <Input
            id="goal"
            value={form.goal}
            onChange={(e) => change("goal", e.target.value)}
            maxLength={MAX_GOAL_LENGTH}
            placeholder="e.g. Preparing for backend job interviews"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="level">Usual level</Label>
          <Select value={form.level} onValueChange={(value) => change("level", value)}>
            <SelectTrigger id="level" className="w-full">
              <SelectValue placeholder="Choose a level" />
            </SelectTrigger>
            <SelectContent>
              {LEVELS.map((level) => (
                <SelectItem key={level.value} value={level.value}>
                  {level.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="language">Lesson language</Label>
          <Select value={form.language} onValueChange={(value) => change("language", value)}>
            <SelectTrigger id="language" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LANGUAGES.map((language) => (
                <SelectItem key={language} value={language}>
                  {language}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="sm:col-span-2">
          <Button type="submit" disabled={saving || !isDirty}>
            {saving ? "Saving…" : "Save preferences"}
          </Button>
        </div>
      </form>
    </Section>
  );
}

export default PreferencesForm;
