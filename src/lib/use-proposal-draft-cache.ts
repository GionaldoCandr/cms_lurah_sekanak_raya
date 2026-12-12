"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PROPOSAL_CATEGORIES } from "@/lib/constants";
import {
  clearProposalDraft,
  loadProposalDraft,
  savePhotoFilesDraft,
  saveTextDraft,
} from "@/lib/draft-storage";

export interface DraftTextState {
  judul: string;
  kategori: string;
  alamatLokasi: string;
  volumeSatuan: string;
  dimensi: string;
  deskripsi: string;
  removedPhotoIds?: string[];
}

interface UseProposalDraftCacheOptions {
  draftKey: string;
  currentText: DraftTextState;
  baselineText: DraftTextState;
  primaryPhoto: File | null;
  extraPhotos: File[];
  validExistingPhotoIds?: string[];
  restoredToastMessage: string;
  onRestoreText: (restored: DraftTextState) => void;
  onRestoreFiles: (primary: File | null, extras: File[]) => void;
  onNotifyInfo: (msg: string) => void;
}

function isTextDifferent(a: DraftTextState, b: DraftTextState): boolean {
  const removedA = a.removedPhotoIds || [];
  const removedB = b.removedPhotoIds || [];
  return (
    a.judul !== b.judul ||
    a.kategori !== b.kategori ||
    a.alamatLokasi !== b.alamatLokasi ||
    a.volumeSatuan !== b.volumeSatuan ||
    a.dimensi !== b.dimensi ||
    a.deskripsi !== b.deskripsi ||
    removedA.length !== removedB.length ||
    removedA.some((id, idx) => id !== removedB[idx])
  );
}

/**
 * Menyimpan dan memulihkan draf teks (localStorage) serta file foto (IndexedDB)
 * secara otomatis agar data isian RT/RW tidak hilang saat halaman di-refresh.
 */
export function useProposalDraftCache({
  draftKey,
  currentText,
  baselineText,
  primaryPhoto,
  extraPhotos,
  validExistingPhotoIds,
  restoredToastMessage,
  onRestoreText,
  onRestoreFiles,
  onNotifyInfo,
}: UseProposalDraftCacheOptions) {
  const [draftReady, setDraftReady] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [draftRestored, setDraftRestored] = useState(false);

  const saveSeqRef = useRef(0);
  const restoredToastShownRef = useRef(false);

  const latestTextRef = useRef(currentText);
  latestTextRef.current = currentText;

  const baselineTextRef = useRef(baselineText);
  baselineTextRef.current = baselineText;

  const hasPhotosRef = useRef(false);
  hasPhotosRef.current = Boolean(primaryPhoto) || extraPhotos.length > 0;

  const validPhotoIdsRef = useRef(validExistingPhotoIds);
  validPhotoIdsRef.current = validExistingPhotoIds;

  const onRestoreTextRef = useRef(onRestoreText);
  onRestoreTextRef.current = onRestoreText;

  const onRestoreFilesRef = useRef(onRestoreFiles);
  onRestoreFilesRef.current = onRestoreFiles;

  const onNotifyInfoRef = useRef(onNotifyInfo);
  onNotifyInfoRef.current = onNotifyInfo;

  useEffect(() => {
    let cancelled = false;

    async function restoreDraft() {
      try {
        const { text, files } = await loadProposalDraft(draftKey);
        if (cancelled) return;

        const base = baselineTextRef.current;
        const validSet = validPhotoIdsRef.current
          ? new Set(validPhotoIdsRef.current)
          : null;

        const restoredRemoved = text?.removedPhotoIds
          ? validSet
            ? text.removedPhotoIds.filter((id) => validSet.has(id))
            : text.removedPhotoIds
          : [];

        const restoredTextState: DraftTextState | null = text
          ? {
              judul: text.judul,
              kategori: PROPOSAL_CATEGORIES.includes(
                text.kategori as (typeof PROPOSAL_CATEGORIES)[number]
              )
                ? text.kategori
                : base.kategori,
              alamatLokasi: text.alamatLokasi,
              volumeSatuan: text.volumeSatuan,
              dimensi: text.dimensi,
              deskripsi: text.deskripsi,
              removedPhotoIds: restoredRemoved,
            }
          : null;

        const hasModifiedText = Boolean(
          restoredTextState && isTextDifferent(restoredTextState, base)
        );
        const hasCachedFiles = Boolean(
          files.primaryPhoto || files.extraPhotos.length > 0
        );

        if (restoredTextState && hasModifiedText) {
          onRestoreTextRef.current(restoredTextState);
        }

        if (hasCachedFiles) {
          onRestoreFilesRef.current(files.primaryPhoto, files.extraPhotos);
        }

        if (hasModifiedText || hasCachedFiles) {
          setDraftSavedAt(text?.updatedAt || Date.now());
          setDraftRestored(true);
          if (!restoredToastShownRef.current) {
            restoredToastShownRef.current = true;
            onNotifyInfoRef.current(restoredToastMessage);
          }
        }
      } finally {
        if (!cancelled) {
          setDraftReady(true);
        }
      }
    }

    void restoreDraft();
    return () => {
      cancelled = true;
    };
  }, [draftKey, restoredToastMessage]);

  const removedKey = (currentText.removedPhotoIds || []).join(",");

  useEffect(() => {
    if (!draftReady) return;

    const snapshot = latestTextRef.current;
    const textDirty = isTextDifferent(snapshot, baselineTextRef.current);

    const timer = window.setTimeout(() => {
      if (!textDirty && !hasPhotosRef.current) {
        saveSeqRef.current += 1;
        setDraftSavedAt(null);
        setDraftRestored(false);
        void clearProposalDraft(draftKey);
        return;
      }

      const now = Date.now();
      saveTextDraft(draftKey, {
        ...snapshot,
        updatedAt: now,
      });
      setDraftSavedAt(now);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    draftReady,
    draftKey,
    currentText.judul,
    currentText.kategori,
    currentText.alamatLokasi,
    currentText.volumeSatuan,
    currentText.dimensi,
    currentText.deskripsi,
    removedKey,
  ]);

  useEffect(() => {
    if (!draftReady) return;

    const seq = ++saveSeqRef.current;
    void savePhotoFilesDraft(draftKey, {
      primaryPhoto,
      extraPhotos,
    }).then(() => {
      if (seq !== saveSeqRef.current) return;
      if (primaryPhoto || extraPhotos.length > 0) {
        const now = Date.now();
        saveTextDraft(draftKey, {
          ...latestTextRef.current,
          updatedAt: now,
        });
        setDraftSavedAt(now);
      } else if (!isTextDifferent(latestTextRef.current, baselineTextRef.current)) {
        setDraftSavedAt(null);
        setDraftRestored(false);
        void clearProposalDraft(draftKey);
      }
    });
  }, [draftReady, draftKey, primaryPhoto, extraPhotos]);

  useEffect(() => {
    if (!draftReady) return;

    const flushSyncDraft = () => {
      const curr = latestTextRef.current;
      const textDirty = isTextDifferent(curr, baselineTextRef.current);
      if (textDirty || hasPhotosRef.current) {
        saveTextDraft(draftKey, {
          ...curr,
          updatedAt: Date.now(),
        });
      }
    };

    window.addEventListener("pagehide", flushSyncDraft);
    window.addEventListener("beforeunload", flushSyncDraft);
    return () => {
      window.removeEventListener("pagehide", flushSyncDraft);
      window.removeEventListener("beforeunload", flushSyncDraft);
    };
  }, [draftReady, draftKey]);

  const clearDraft = useCallback(async () => {
    saveSeqRef.current += 1;
    setDraftSavedAt(null);
    setDraftRestored(false);
    await clearProposalDraft(draftKey);
  }, [draftKey]);

  return {
    draftSavedAt,
    draftRestored,
    clearDraft,
  };
}
