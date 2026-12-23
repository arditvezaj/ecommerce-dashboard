"use client";

import { Camera, ImagePlus, Trash2, Upload, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/i18n-provider";
import { getErrorMessage } from "@/lib/errors";
import { mediaService } from "@/services/media-service";

const canvasToBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Unable to capture image."));
        }
      },
      "image/jpeg",
      0.9,
    );
  });

export function ImageUploader({
  value,
  onChange,
  multiple = false,
  label = "Images",
}: {
  value: string[];
  onChange: (nextValue: string[]) => void;
  multiple?: boolean;
  label?: string;
}) {
  const { t } = useI18n();
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play();
    }
  }, [cameraOpen]);

  const addImages = (images: string[]) => {
    onChange(multiple ? [...value, ...images] : images.slice(0, 1));
  };

  const uploadImages = async (files: readonly Blob[]) => {
    setUploadError(null);
    setUploading(true);

    try {
      const images = await Promise.all(
        files.map((file, index) => mediaService.uploadImage(file, `${label} ${index + 1}`)),
      );
      addImages(images);
    } catch (error) {
      setUploadError(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) {
      return;
    }

    await uploadImages(Array.from(files).filter((file) => file.type.startsWith("image/")));
  };

  const openCamera = async () => {
    setCameraError(null);

    if (!navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch {
      setCameraError("Camera access was unavailable. You can still choose an image file.");
      cameraInputRef.current?.click();
    }
  };

  const closeCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const context = canvas.getContext("2d");
    context?.drawImage(video, 0, 0, canvas.width, canvas.height);
    await uploadImages([await canvasToBlob(canvas)]);
    closeCamera();
  };

  const removeImage = (index: number) => {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  };

  return (
    <div className="rounded-lg border border-border/70 bg-card/70 p-3">
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*"
        multiple={multiple}
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(event) => void handleFiles(event.target.files)}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ImagePlus className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">{t(label)}</p>
            <p className="text-xs text-muted-foreground">{t("Upload from your computer or capture with camera.")}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => uploadInputRef.current?.click()}
            disabled={uploading}
          >
            <Upload className="h-4 w-4" />
            {uploading ? t("Uploading...") : t("Upload")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={() => void openCamera()} disabled={uploading}>
            <Camera className="h-4 w-4" />
            {t("Camera")}
          </Button>
        </div>
      </div>
      {cameraError ? <p className="mt-2 text-xs text-destructive">{t(cameraError)}</p> : null}
      {uploadError ? <p className="mt-2 text-xs text-destructive">{uploadError}</p> : null}
      {value.length > 0 ? (
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {value.map((image, index) => (
            <div key={`${image.slice(0, 24)}-${index}`} className="group relative h-32 overflow-hidden rounded-lg border border-border bg-muted/35">
              <Image
                src={image}
                alt={`${t("Selected")} ${index + 1}`}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 260px, (min-width: 640px) 50vw, 100vw"
                unoptimized
              />
              <button
                type="button"
                className="absolute right-2 top-2 flex h-8 w-8 cursor-pointer items-center justify-center rounded-md bg-card text-danger opacity-95 shadow-sm transition-transform hover:scale-105"
                onClick={() => removeImage(index)}
                aria-label={t("Remove image")}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-3 rounded-lg border border-dashed border-border bg-muted/25 p-6 text-center text-sm text-muted-foreground">
          {t("No image selected yet.")}
        </div>
      )}
      {cameraOpen ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/70 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeCamera();
          }}
        >
          <div className="w-full max-w-2xl rounded-lg border border-border bg-card p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="font-semibold">{t("Take a picture")}</h2>
              <Button type="button" variant="ghost" size="icon" onClick={closeCamera} aria-label={t("Close camera")}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <video ref={videoRef} className="aspect-video w-full rounded-lg bg-black object-cover" playsInline muted />
            <div className="mt-4 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={closeCamera}>
                {t("Cancel")}
              </Button>
              <Button type="button" onClick={() => void capturePhoto()} disabled={uploading}>
                <Camera className="h-4 w-4" />
                {uploading ? t("Uploading...") : t("Capture")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
