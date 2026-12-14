"use client";

import type { FormEvent, ReactElement } from "react";
import { useState } from "react";

import { ImageUploadField } from "@/components/admin/shared/image-upload-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { getApiErrorMessage } from "@/lib/common/api-error-message";
import {
  useCreateVenueMutation,
  useUpdateVenueMutation,
} from "@/lib/redux/admin-api";

type VenueFormValues = {
  id?: string;
  slug: string;
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  email?: string | null;
  coverImage?: string | null;
  description?: string | null;
  facilities?: string[];
  isPopular?: boolean;
  popularityRank?: number | null;
};

type VenueFormDialogProps =
  | {
      mode: "create";
      trigger: ReactElement;
    }
  | {
      mode: "edit";
      trigger: ReactElement;
      venue: VenueFormValues;
    };

export function VenueFormDialog(props: VenueFormDialogProps) {
  const { mode, trigger } = props;
  const venue = mode === "edit" ? props.venue : null;

  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [popular, setPopular] = useState(venue?.isPopular ?? false);
  const [createVenue, { isLoading: isCreating }] = useCreateVenueMutation();
  const [updateVenue, { isLoading: isUpdating }] = useUpdateVenueMutation();

  const isLoading = isCreating || isUpdating;

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setError("");
      setPopular(venue?.isPopular ?? false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const name = String(formData.get("name") ?? "").trim();
    const slug = String(formData.get("slug") ?? "").trim();
    const address = String(formData.get("address") ?? "").trim();
    const city = String(formData.get("city") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const coverImage = String(formData.get("coverImage") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const facilitiesRaw = String(formData.get("facilities") ?? "");

    const facilities = facilitiesRaw
      ? facilitiesRaw
          .split(",")
          .map((f) => f.trim())
          .filter(Boolean)
      : [];

    const rankRaw = String(formData.get("popularityRank") ?? "");
    const parsedRank = Number(rankRaw);
    const popularityRank =
      popular && Number.isInteger(parsedRank) && parsedRank > 0
        ? parsedRank
        : null;

    try {
      if (mode === "create") {
        if (!name || !slug || !address || !city) return;

        await createVenue({
          name,
          slug,
          address,
          city,
          phone: phone || undefined,
          email: email || undefined,
          coverImage: coverImage || undefined,
          description: description || undefined,
          facilities,
          isPopular: popular,
          popularityRank,
        }).unwrap();

        form.reset();
        setPopular(false);
        setOpen(false);
        return;
      }

      await updateVenue({
        slug: venue!.slug,
        body: {
          name,
          address,
          city,
          phone: phone || null,
          email: email || null,
          coverImage: coverImage || null,
          description: description || null,
          facilities,
          isPopular: popular,
          popularityRank,
        },
      }).unwrap();

      setOpen(false);
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          mode === "create" ? "Gagal membuat venue" : "Gagal memperbarui venue",
        ),
      );
    }
  }

  const title = mode === "create" ? "Tambah Venue Baru" : "Edit Venue";
  const description =
    mode === "create"
      ? "Isi data venue. Field bertanda * wajib diisi."
      : "Perbarui detail venue. Field bertanda * wajib diisi.";
  const submitLabel = isLoading
    ? "Menyimpan..."
    : mode === "create"
      ? "Simpan Venue"
      : "Perbarui Venue";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger} />

      <DialogContent className="flex max-h-[calc(100vh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogHeader className="shrink-0 gap-1.5 border-b px-4 py-4">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-1.5">
              <Label htmlFor={`${mode}-venue-name`}>Nama venue *</Label>
              <Input
                id={`${mode}-venue-name`}
                name="name"
                placeholder="SportHub Arena Jakarta"
                defaultValue={venue?.name ?? ""}
                required
              />
            </div>

            {mode === "create" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="create-venue-slug">Slug *</Label>
                  <Input
                    id="create-venue-slug"
                    name="slug"
                    placeholder="smash-padel-club-kemang"
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="create-venue-city">Kota *</Label>
                  <Input
                    id="create-venue-city"
                    name="city"
                    placeholder="Jakarta"
                    required
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-venue-city">Kota *</Label>
                  <Input
                    id="edit-venue-city"
                    name="city"
                    placeholder="Jakarta"
                    defaultValue={venue?.city ?? ""}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-venue-phone">Telepon</Label>
                  <Input
                    id="edit-venue-phone"
                    name="phone"
                    placeholder="+62 812-xxxx-xxxx"
                    defaultValue={venue?.phone ?? ""}
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor={`${mode}-venue-address`}>Alamat *</Label>
              <Input
                id={`${mode}-venue-address`}
                name="address"
                placeholder="Jl. Sudirman No. 123, Jakarta Selatan"
                defaultValue={venue?.address ?? ""}
                required
              />
            </div>

            {mode === "create" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="create-venue-phone">Nomor WhatsApp CS</Label>
                  <Input
                    id="create-venue-phone"
                    name="phone"
                    placeholder="081234567890"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="create-venue-email">Email</Label>
                  <Input
                    id="create-venue-email"
                    name="email"
                    type="email"
                    placeholder="info@sportbook.com"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="edit-venue-email">Email</Label>
                <Input
                  id="edit-venue-email"
                  name="email"
                  type="email"
                  placeholder="info@sportbook.com"
                  defaultValue={venue?.email ?? ""}
                />
              </div>
            )}

            <ImageUploadField
              id={`${mode}-venue-coverImage`}
              name="coverImage"
              label="Gambar cover"
              initialUrl={venue?.coverImage ?? ""}
            />

            <div className="space-y-1.5">
              <Label htmlFor={`${mode}-venue-description`}>Deskripsi</Label>
              <Textarea
                id={`${mode}-venue-description`}
                name="description"
                placeholder="Deskripsi singkat tentang venue..."
                defaultValue={venue?.description ?? ""}
                rows={3}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`${mode}-venue-facilities`}>Fasilitas venue</Label>
              <Input
                id={`${mode}-venue-facilities`}
                name="facilities"
                placeholder="Free Wi-Fi, AC Lounge, Hot Shower, Parkir Luas"
                defaultValue={venue?.facilities?.join(", ") ?? ""}
              />
              <p className="text-xs text-slate-500">Pisahkan dengan koma.</p>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="space-y-0.5">
                <Label htmlFor={`${mode}-venue-popular`}>
                  Tampilkan di Popular Venues
                </Label>
                <p className="text-xs text-muted-foreground">
                  Venue ini akan muncul di homepage.
                </p>
              </div>
              <Switch
                id={`${mode}-venue-popular`}
                checked={popular}
                onCheckedChange={setPopular}
                size="sm"
              />
            </div>

            {popular && (
              <div className="space-y-1.5">
                <Label htmlFor={`${mode}-venue-rank`}>Urutan popular</Label>
                <Input
                  id={`${mode}-venue-rank`}
                  name="popularityRank"
                  type="number"
                  min={1}
                  placeholder="1"
                  defaultValue={venue?.popularityRank ?? ""}
                />
                <p className="text-xs text-muted-foreground">
                  Angka terkecil tampil paling depan.
                </p>
              </div>
            )}

            {error && <p className="text-sm text-red-500">{error}</p>}
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0 gap-2 rounded-none border-t bg-muted/80 px-4 py-3 sm:flex-row sm:justify-end">
            <DialogClose className="group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-input bg-background px-4 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50">
              Batal
            </DialogClose>
            <Button
              type="submit"
              disabled={isLoading}
              className="bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
