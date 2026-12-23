import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';

export type TranslateFn = (key: string, fallback?: string) => string;
export type CurriculumSourceType = 'structured' | 'file';
export type CurriculumScopeType = 'academy_private' | 'academy_general';

export interface PreviewDocumentPayload {
  file_url: string;
  file_name: string;
  mime_type: string;
}

export interface UseCurriculumManagementProps {
  academyId?: string | null;
  currentLang?: string;
  t?: TranslateFn;
}

export interface CurriculumItemFormValues {
  id: string | null;
  level_id: string;
  titleText: string;
  item_type: string;
  content_type: string;
  surah_number: string | number;
  from_ayah: string | number;
  to_ayah: string | number;
  book_name: string;
  chapter_number: string | number;
  from_page: string | number;
  to_page: string | number;
  estimated_duration: string | number;
}

export interface SaveCurriculumParams {
  mode: 'create' | 'rename';
  title: string;
  category?: string;
  sourceType?: CurriculumSourceType;
  curriculumScope?: CurriculumScopeType;
  file?: File | null;
}

const SUPPORTED_LANGS = ['ar', 'en', 'fr', 'tr', 'ur', 'id'] as const;
const STORAGE_BUCKET = 'documents';
const REORDER_OFFSET = 10000;

export const toSafeText = (val: unknown, lang = 'ar'): string => {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string' || typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    const normalizedLang = String(lang || 'ar').split('-')[0].toLowerCase();
    const picked =
      obj[normalizedLang] ||
      obj[lang] ||
      obj.ar ||
      obj.en ||
      obj.fr ||
      obj.tr ||
      obj.ur ||
      obj.id ||
      Object.values(obj).find((v) => typeof v === 'string' || typeof v === 'number');
    if (typeof picked === 'string' || typeof picked === 'number') return String(picked);
    return '';
  }
  return '';
};

const buildLocalizedTitle = (
  existingTitle: unknown,
  cleanTitle: string,
  lang: string
): Record<string, string> => {
  const base: Record<string, string> = {};
  if (existingTitle && typeof existingTitle === 'object') {
    for (const key of SUPPORTED_LANGS) {
      const currentVal = (existingTitle as Record<string, unknown>)[key];
      if (typeof currentVal === 'string' && currentVal.trim()) {
        base[key] = currentVal.trim();
      }
    }
  }
  const normalized = String(lang || 'ar').split('-')[0].toLowerCase();
  const activeKey = SUPPORTED_LANGS.includes(normalized as (typeof SUPPORTED_LANGS)[number])
    ? normalized
    : 'ar';
  base[activeKey] = cleanTitle;
  return base;
};

const parseNullableInt = (val: unknown): number | null => {
  if (val === '' || val === null || val === undefined) return null;
  const num = Number(val);
  return Number.isNaN(num) ? null : Math.trunc(num);
};

const parsePassingScore = (val: unknown): number => {
  if (val === '' || val === null || val === undefined) return 70;
  const num = Number(val);
  if (!Number.isFinite(num)) return 70;
  return Math.max(0, Math.min(100, Math.trunc(num)));
};

const sanitizeStorageFileName = (fileName: string): string => {
  const cleaned = fileName.replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned || 'curriculum-file';
};

const extractStoragePath = (fileUrl?: string | null): string | null => {
  if (!fileUrl) return null;

  try {
    const parsed = new URL(fileUrl);
    const possibleMarkers = [
      `/object/public/${STORAGE_BUCKET}/`,
      `/object/sign/${STORAGE_BUCKET}/`,
      `/object/authenticated/${STORAGE_BUCKET}/`,
      `/${STORAGE_BUCKET}/`,
    ];

    for (const marker of possibleMarkers) {
      const idx = parsed.pathname.indexOf(marker);
      if (idx !== -1) {
        return decodeURIComponent(parsed.pathname.slice(idx + marker.length));
      }
    }
  } catch {
    const fallbackMarkers = [
      `/object/public/${STORAGE_BUCKET}/`,
      `/object/sign/${STORAGE_BUCKET}/`,
      `/object/authenticated/${STORAGE_BUCKET}/`,
      `/${STORAGE_BUCKET}/`,
    ];

    for (const marker of fallbackMarkers) {
      const idx = fileUrl.indexOf(marker);
      if (idx !== -1) {
        return decodeURIComponent(fileUrl.slice(idx + marker.length).split('?')[0]);
      }
    }
  }

  return null;
};

const applyReorderOffsetAndFinal = async (
  table: 'curriculum_levels' | 'curriculum_items',
  idsInOrder: string[],
  offset = REORDER_OFFSET
) => {
  for (let i = 0; i < idsInOrder.length; i += 1) {
    const { error } = await supabase
      .from(table)
      .update({ order_index: offset + i + 1 })
      .eq('id', idsInOrder[i]);
    if (error) throw error;
  }

  for (let i = 0; i < idsInOrder.length; i += 1) {
    const { error } = await supabase
      .from(table)
      .update({ order_index: i + 1 })
      .eq('id', idsInOrder[i]);
    if (error) throw error;
  }
};

export default function useCurriculumManagement({
  academyId,
  currentLang = 'ar',
  t,
}: UseCurriculumManagementProps = {}) {
  const queryClient = useQueryClient();
  const normalizedLang = String(currentLang || 'ar').split('-')[0].toLowerCase();

  const translate = useCallback(
    (key: string, fallback: string) => (t ? t(key, fallback) : fallback),
    [t]
  );

  const [curricula, setCurricula] = useState<any[]>([]);
  const [selectedCurriculumId, setSelectedCurriculumId] = useState<string>('');
  const selectedCurriculumIdRef = useRef<string>('');
  const [levels, setLevels] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [openingFile, setOpeningFile] = useState<boolean>(false);
  const [dataVersion, setDataVersion] = useState<number>(0);
  const [feedback, setFeedback] = useState<{ type: '' | 'success' | 'error'; text: string }>({
    type: '',
    text: '',
  });

  useEffect(() => {
    selectedCurriculumIdRef.current = selectedCurriculumId;
  }, [selectedCurriculumId]);

  const activeCurriculum = useMemo(
    () => curricula.find((c) => c.id === selectedCurriculumId) || null,
    [curricula, selectedCurriculumId]
  );

  const clearFeedback = useCallback(() => {
    setFeedback({ type: '', text: '' });
  }, []);

  const showSuccess = useCallback((msg: string) => {
    setFeedback({ type: 'success', text: msg });
  }, []);

  const showError = useCallback((msg: string) => {
    setFeedback({ type: 'error', text: msg });
  }, []);

  const fetchCurriculumDetails = useCallback(
    async (curriculumId: string) => {
      if (!curriculumId) {
        setLevels([]);
        return;
      }

      const { data: levelsRows, error: levelsError } = await supabase
        .from('curriculum_levels')
        .select('id, curriculum_id, title, order_index, passing_score')
        .eq('curriculum_id', curriculumId)
        .order('order_index', { ascending: true });

      if (levelsError) throw levelsError;

      const levelsList = Array.isArray(levelsRows) ? levelsRows : [];
      const levelIds = levelsList.map((l) => l.id);

      let rawItemsByLevelId: Record<string, any[]> = {};
      if (levelIds.length > 0) {
        const { data: itemsRows, error: itemsError } = await supabase
          .from('curriculum_items')
          .select(`
            id,
            level_id,
            title,
            item_type,
            content_type,
            surah_number,
            from_ayah,
            to_ayah,
            book_name,
            chapter_number,
            from_page,
            to_page,
            estimated_duration,
            order_index
          `)
          .in('level_id', levelIds)
          .order('order_index', { ascending: true });

        if (itemsError) throw itemsError;

        rawItemsByLevelId = (itemsRows || []).reduce((acc: Record<string, any[]>, row: any) => {
          if (!acc[row.level_id]) acc[row.level_id] = [];
          acc[row.level_id].push(row);
          return acc;
        }, {});
      }

      const itemIds = Object.values(rawItemsByLevelId)
        .flat()
        .map((it: any) => it?.id)
        .filter(Boolean);

      let questionsCountByItemId: Record<string, number> = {};
      if (itemIds.length > 0) {
        const { data: questionsRows, error: questionsError } = await supabase
          .from('curriculum_questions')
          .select('id, curriculum_item_id')
          .eq('is_active', true)
          .in('curriculum_item_id', itemIds);

        if (questionsError) throw questionsError;

        questionsCountByItemId = (questionsRows || []).reduce(
          (acc: Record<string, number>, row: any) => {
            if (row?.curriculum_item_id) {
              acc[row.curriculum_item_id] =
                (acc[row.curriculum_item_id] || 0) + 1;
            }
            return acc;
          },
          {}
        );
      }

      const itemsByLevelId: Record<string, any[]> = {};
      Object.entries(rawItemsByLevelId).forEach(([lvlId, rows]) => {
        itemsByLevelId[lvlId] = rows.map((row: any) => ({
          ...row,
          questions_count: questionsCountByItemId[row.id] || 0,
          displayTitle:
            toSafeText(row.title, normalizedLang) ||
            translate('curriculum.items.untitled', 'عنصر بدون عنوان'),
        }));
      });

      let studentsCountByLevelId: Record<string, number> = {};
      if (levelIds.length > 0 && academyId) {
        const { data: studentsRows, error: studentsError } = await supabase
          .from('students')
          .select('id, curriculum_level_id')
          .eq('academy_id', academyId)
          .eq('is_archived', false)
          .in('curriculum_level_id', levelIds);

        if (studentsError) throw studentsError;

        studentsCountByLevelId = (studentsRows || []).reduce(
          (acc: Record<string, number>, row: any) => {
            if (row?.curriculum_level_id) {
              acc[row.curriculum_level_id] = (acc[row.curriculum_level_id] || 0) + 1;
            }
            return acc;
          },
          {}
        );
      }

      const formatted = levelsList.map((lvl: any) => {
        const lvlItems = itemsByLevelId[lvl.id] || [];
        return {
          ...lvl,
          level_name:
            toSafeText(lvl.title, normalizedLang) ||
            translate('curriculum.levels.untitled', 'مستوى بدون عنوان'),
          items_count: lvlItems.length,
          students_count: studentsCountByLevelId[lvl.id] || 0,
          items: lvlItems,
        };
      });

      setLevels(formatted);
    },
    [academyId, normalizedLang, translate]
  );

  const loadAllCurricula = useCallback(
    async (preferredCurriculumId = '', options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);

      if (!academyId) {
        setCurricula([]);
        setSelectedCurriculumId('');
        selectedCurriculumIdRef.current = '';
        setLevels([]);
        if (!silent) setLoading(false);
        return;
      }

      if (!silent) setLoading(true);
      try {
        const curriculaQueryKey = ['curricula', academyId, 'management'];

        const rawList = await queryClient.fetchQuery({
          queryKey: curriculaQueryKey,
          staleTime: 15_000,
          queryFn: async () => {
            const { data: curriculaRows, error } = await supabase
              .from('curricula')
              .select(`
                id,
                academy_id,
                title,
                category,
                is_active,
                created_at,
                file_id,
                source_type,
                curriculum_scope
              `)
              .eq('academy_id', academyId)
              .order('created_at', { ascending: true });

            if (error) throw error;
            return Array.isArray(curriculaRows) ? curriculaRows : [];
          },
        });

        const fileIds = Array.from(
          new Set(rawList.map((c: any) => c.file_id).filter(Boolean))
        );

        let filesById: Record<string, any> = {};
        if (fileIds.length > 0) {
          const { data: filesRows, error: filesError } = await supabase
            .from('files')
            .select('id, file_url, file_name, file_size, mime_type, bucket_name')
            .in('id', fileIds)
            .eq('academy_id', academyId);

          if (filesError) throw filesError;

          filesById = (filesRows || []).reduce((acc: Record<string, any>, f: any) => {
            acc[f.id] = f;
            return acc;
          }, {});
        }

        const curriculumIds = rawList.map((c: any) => c.id).filter(Boolean);
        const levelsCountByCurriculumId: Record<string, number> = {};
        const itemsCountByCurriculumId: Record<string, number> = {};

        if (curriculumIds.length > 0) {
          const { data: levelsRows, error: levelsError } = await supabase
            .from('curriculum_levels')
            .select('id, curriculum_id')
            .in('curriculum_id', curriculumIds);

          if (levelsError) throw levelsError;

          const levelToCurriculumId: Record<string, string> = {};
          const levelIds: string[] = [];

          (levelsRows || []).forEach((lvl: any) => {
            if (!lvl?.id || !lvl?.curriculum_id) return;
            levelToCurriculumId[lvl.id] = lvl.curriculum_id;
            levelIds.push(lvl.id);
            levelsCountByCurriculumId[lvl.curriculum_id] =
              (levelsCountByCurriculumId[lvl.curriculum_id] || 0) + 1;
          });

          if (levelIds.length > 0) {
            const { data: itemsRows, error: itemsError } = await supabase
              .from('curriculum_items')
              .select('id, level_id')
              .in('level_id', levelIds);

            if (itemsError) throw itemsError;

            (itemsRows || []).forEach((item: any) => {
              const currId = levelToCurriculumId[item.level_id];
              if (!currId) return;
              itemsCountByCurriculumId[currId] =
                (itemsCountByCurriculumId[currId] || 0) + 1;
            });
          }
        }

        const halaqasCountByCurriculumId: Record<string, number> = {};
        if (curriculumIds.length > 0) {
          const { data: halaqasRows, error: halaqasError } = await supabase
            .from('halaqas')
            .select('id, curriculum_id')
            .eq('academy_id', academyId)
            .eq('is_archived', false)
            .in('curriculum_id', curriculumIds);

          if (halaqasError) throw halaqasError;

          (halaqasRows || []).forEach((h: any) => {
            if (!h?.curriculum_id) return;
            halaqasCountByCurriculumId[h.curriculum_id] =
              (halaqasCountByCurriculumId[h.curriculum_id] || 0) + 1;
          });
        }

        const list = rawList.map((c: any) => ({
          ...c,
          is_active: c.is_active !== false,
          source_type: c.source_type || 'structured',
          curriculum_scope: c.curriculum_scope || 'academy_private',
          file: c.file_id ? filesById[c.file_id] || null : null,
          levelsCount: levelsCountByCurriculumId[c.id] || 0,
          itemsCount: itemsCountByCurriculumId[c.id] || 0,
          halaqasCount: halaqasCountByCurriculumId[c.id] || 0,
          displayTitle:
            toSafeText(c.title, normalizedLang) ||
            translate('curriculum.untitled', 'منهج بدون عنوان'),
        }));

        setCurricula(list);

        const currentSelected = selectedCurriculumIdRef.current;
        const targetId =
          preferredCurriculumId && list.some((c) => c.id === preferredCurriculumId)
            ? preferredCurriculumId
            : currentSelected && list.some((c) => c.id === currentSelected)
            ? currentSelected
            : list[0]?.id || '';

        setSelectedCurriculumId(targetId);
        selectedCurriculumIdRef.current = targetId;
        await fetchCurriculumDetails(targetId);
      } catch (err: any) {
        console.error('Error loading curricula:', err);
        showError(
          translate('curriculum.errors.loadFailed', 'تعذر تحميل بيانات المناهج والمستويات.')
        );
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [academyId, queryClient, normalizedLang, fetchCurriculumDetails, showError, translate]
  );

  useEffect(() => {
    let active = true;
    selectedCurriculumIdRef.current = '';
    setSelectedCurriculumId('');
    setLevels([]);

    if (active) {
      loadAllCurricula();
    }

    return () => {
      active = false;
    };
  }, [academyId, loadAllCurricula]);

  const selectCurriculum = useCallback(
    async (nextId: string) => {
      setSelectedCurriculumId(nextId);
      selectedCurriculumIdRef.current = nextId;
      clearFeedback();
      try {
        await fetchCurriculumDetails(nextId);
      } catch (err: any) {
        console.error('Error selecting curriculum:', err);
        showError(
          translate('curriculum.errors.loadFailed', 'تعذر تحميل مستويات المنهج المختار.')
        );
      }
    },
    [clearFeedback, fetchCurriculumDetails, showError, translate]
  );

  const openCurriculumFile = useCallback(
    async (curriculum: any): Promise<PreviewDocumentPayload | null> => {
      const fileObj = curriculum?.file;
      if (!fileObj) {
        showError(
          translate('curriculum.errors.fileNotFound', 'لا يوجد ملف مرفق بهذا المنهج.')
        );
        return null;
      }

      const fileName =
        fileObj.file_name ||
        curriculum?.displayTitle ||
        translate('curriculum.file.defaultName', 'ملف المنهج المرفق');
      const mimeType = fileObj.mime_type || '';
      const bucketName = fileObj.bucket_name || STORAGE_BUCKET;
      const storagePath = extractStoragePath(fileObj.file_url);

      if (!storagePath) {
        if (fileObj.file_url) {
          return {
            file_url: fileObj.file_url,
            file_name: fileName,
            mime_type: mimeType,
          };
        }
        showError(
          translate('curriculum.errors.invalidPath', 'تعذر تحديد مسار الملف في التخزين.')
        );
        return null;
      }

      setOpeningFile(true);
      clearFeedback();
      try {
        const { data, error } = await supabase.storage
          .from(bucketName)
          .createSignedUrl(storagePath, 300);

        if (error) throw error;
        if (!data?.signedUrl) {
          throw new Error('missing_signed_url');
        }

        return {
          file_url: data.signedUrl,
          file_name: fileName,
          mime_type: mimeType,
        };
      } catch (err: any) {
        console.error('Error opening curriculum file:', err);
        showError(
          translate('curriculum.errors.openFileFailed', 'حدث خطأ أثناء فتح الملف.')
        );
        return null;
      } finally {
        setOpeningFile(false);
      }
    },
    [clearFeedback, showError, translate]
  );

  const invalidateCurriculaCache = useCallback(() => {
    if (!academyId) return;
    queryClient.removeQueries({ queryKey: ['curricula', academyId, 'management'] });
    queryClient.invalidateQueries({ queryKey: ['curricula', academyId] });
    queryClient.invalidateQueries({ queryKey: ['curricula'] });
  }, [academyId, queryClient]);

  const uploadCurriculumFile = useCallback(
    async (file: File): Promise<{ fileId: string; storagePath: string }> => {
      const { data: userData } = await supabase.auth.getUser();
      const currentUserId = userData?.user?.id || null;

      const safeName = sanitizeStorageFileName(file.name);
      const storagePath = `curricula/${academyId}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(storagePath, file, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(storagePath);

      const { data: fileRow, error: fileInsertError } = await supabase
        .from('files')
        .insert([
          {
            academy_id: academyId,
            file_url: publicUrlData?.publicUrl || storagePath,
            file_name: file.name,
            file_size: file.size,
            mime_type: file.type || 'application/octet-stream',
            bucket_name: STORAGE_BUCKET,
            created_by: currentUserId,
          },
        ])
        .select('id')
        .single();

      if (fileInsertError) throw fileInsertError;
      return { fileId: fileRow.id, storagePath };
    },
    [academyId]
  );

  const saveCurriculum = useCallback(
    async ({
      mode,
      title,
      category,
      sourceType = 'structured',
      curriculumScope = 'academy_private',
      file = null,
    }: SaveCurriculumParams): Promise<boolean> => {
      const cleanTitle = (title || '').trim();
      if (!cleanTitle || !academyId || saving) return false;

      if (mode === 'create' && sourceType === 'file' && !file) {
        showError(
          translate('curriculum.errors.fileRequired', 'برجاء اختيار ملف قبل الحفظ.')
        );
        return false;
      }

      setSaving(true);
      clearFeedback();

      let uploadedStoragePath: string | null = null;
      let createdFileId: string | null = null;

      try {
        if (mode === 'create') {
          if (sourceType === 'file' && file) {
            const uploaded = await uploadCurriculumFile(file);
            createdFileId = uploaded.fileId;
            uploadedStoragePath = uploaded.storagePath;
          }

          const { data: created, error } = await supabase
            .from('curricula')
            .insert([
              {
                academy_id: academyId,
                title: buildLocalizedTitle(null, cleanTitle, normalizedLang),
                category: category || 'quran',
                is_active: true,
                source_type: sourceType,
                curriculum_scope: curriculumScope,
                file_id: createdFileId,
              },
            ])
            .select('id')
            .single();

          if (error) throw error;

          invalidateCurriculaCache();
          await loadAllCurricula(created.id, { silent: true });
          setDataVersion((v) => v + 1);
          showSuccess(
            translate('curriculum.messages.curriculumCreated', 'تم إنشاء المنهج بنجاح.')
          );
          return true;
        }

        if (mode === 'rename' && activeCurriculum) {
          const updatedTitleJson = buildLocalizedTitle(
            activeCurriculum.title,
            cleanTitle,
            normalizedLang
          );

          const oldFileId = activeCurriculum.file_id || activeCurriculum.file?.id || null;
          const oldStoragePath = extractStoragePath(activeCurriculum.file?.file_url);
          const oldBucketName = activeCurriculum.file?.bucket_name || STORAGE_BUCKET;

          const updatePayload: Record<string, any> = {
            title: updatedTitleJson,
            category: category || activeCurriculum.category || 'quran',
            curriculum_scope:
              curriculumScope || activeCurriculum.curriculum_scope || 'academy_private',
          };

          if (file) {
            const uploaded = await uploadCurriculumFile(file);
            createdFileId = uploaded.fileId;
            uploadedStoragePath = uploaded.storagePath;
            updatePayload.file_id = createdFileId;
          }

          const { error } = await supabase
            .from('curricula')
            .update(updatePayload)
            .eq('id', activeCurriculum.id)
            .eq('academy_id', academyId);

          if (error) throw error;

          if (file && oldFileId && oldFileId !== createdFileId) {
            await supabase.from('files').delete().eq('id', oldFileId).eq('academy_id', academyId);
            if (oldStoragePath) {
              await supabase.storage.from(oldBucketName).remove([oldStoragePath]);
            }
          }

          invalidateCurriculaCache();
          await loadAllCurricula(activeCurriculum.id, { silent: true });
          setDataVersion((v) => v + 1);
          showSuccess(
            translate('curriculum.messages.curriculumRenamed', 'تم تحديث بيانات المنهج بنجاح.')
          );
          return true;
        }

        return false;
      } catch (err: any) {
        console.error('Error saving curriculum:', err);
        if (createdFileId) {
          await supabase.from('files').delete().eq('id', createdFileId).eq('academy_id', academyId);
        }
        if (uploadedStoragePath) {
          await supabase.storage.from(STORAGE_BUCKET).remove([uploadedStoragePath]);
        }

        showError(
          translate('curriculum.errors.saveCurriculumFailed', 'تعذر حفظ بيانات المنهج.')
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [
      academyId,
      saving,
      clearFeedback,
      uploadCurriculumFile,
      normalizedLang,
      invalidateCurriculaCache,
      loadAllCurricula,
      showSuccess,
      translate,
      activeCurriculum,
      showError,
    ]
  );

  const toggleActiveCurriculum = useCallback(
    async (curriculum: any): Promise<boolean> => {
      if (!curriculum?.id || !academyId || saving) return false;
      const nextActive = !(curriculum.is_active !== false);

      setSaving(true);
      clearFeedback();
      try {
        const { error } = await supabase
          .from('curricula')
          .update({ is_active: nextActive })
          .eq('id', curriculum.id)
          .eq('academy_id', academyId);

        if (error) throw error;

        setCurricula((prev) =>
          prev.map((c) => (c.id === curriculum.id ? { ...c, is_active: nextActive } : c))
        );
        invalidateCurriculaCache();
        setDataVersion((v) => v + 1);
        showSuccess(
          nextActive
            ? translate('curriculum.messages.curriculumActivated', 'تم تفعيل المنهج بنجاح.')
            : translate('curriculum.messages.curriculumDeactivated', 'تم إيقاف المنهج بنجاح.')
        );
        return true;
      } catch (err: any) {
        console.error('Error toggling curriculum active state:', err);
        showError(
          translate('curriculum.errors.toggleActiveFailed', 'تعذر تحديث حالة المنهج.')
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [academyId, saving, clearFeedback, invalidateCurriculaCache, showSuccess, showError, translate]
  );

  const deleteCurriculum = useCallback(
    async (curriculum: any): Promise<boolean> => {
      if (!curriculum?.id || !academyId || saving) return false;

      setSaving(true);
      clearFeedback();
      try {
        const { count, error: certCheckError } = await supabase
          .from('certificates')
          .select('id', { count: 'exact', head: true })
          .eq('curriculum_id', curriculum.id);

        if (certCheckError) throw certCheckError;

        if ((count ?? 0) > 0) {
          showError(
            translate(
              'curriculum.errors.deleteBlockedByCertificates',
              'لا يمكن حذف هذا المنهج لوجود شهادات صادرة مرتبطة به. يجب أرشفة أو معالجة الشهادات أولاً.'
            )
          );
          return false;
        }

        const fileId = curriculum.file_id || curriculum.file?.id || null;
        const storagePath = extractStoragePath(curriculum.file?.file_url);
        const bucketName = curriculum.file?.bucket_name || STORAGE_BUCKET;

        const { error } = await supabase
          .from('curricula')
          .delete()
          .eq('id', curriculum.id)
          .eq('academy_id', academyId);

        if (error) throw error;

        if (fileId) {
          await supabase.from('files').delete().eq('id', fileId).eq('academy_id', academyId);
        }
        if (storagePath) {
          await supabase.storage.from(bucketName).remove([storagePath]);
        }

        const remaining = curricula.filter((c) => c.id !== curriculum.id);
        const nextPreferredId = remaining[0]?.id || '';

        invalidateCurriculaCache();
        await loadAllCurricula(nextPreferredId, { silent: true });
        setDataVersion((v) => v + 1);
        showSuccess(
          translate('curriculum.messages.curriculumDeleted', 'تم حذف المنهج بنجاح.')
        );
        return true;
      } catch (err: any) {
        console.error('Error deleting curriculum:', err);
        showError(
          translate('curriculum.errors.deleteCurriculumFailed', 'تعذر حذف المنهج.')
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [
      academyId,
      saving,
      clearFeedback,
      curricula,
      invalidateCurriculaCache,
      loadAllCurricula,
      showSuccess,
      showError,
      translate,
    ]
  );

  const saveLevel = useCallback(
    async ({
      mode,
      levelId,
      title,
      passingScore,
    }: {
      mode: 'create' | 'rename';
      levelId?: string | null;
      title: string;
      passingScore?: number | string;
    }): Promise<boolean> => {
      const cleanTitle = (title || '').trim();
      if (!cleanTitle || !selectedCurriculumId || saving) return false;

      setSaving(true);
      clearFeedback();
      try {
        const parsedPassing = parsePassingScore(passingScore);

        if (mode === 'create') {
          const nextOrder =
            levels.reduce(
              (maxVal, lvl) => Math.max(maxVal, Number(lvl.order_index) || 0),
              0
            ) + 1;

          const { error } = await supabase.from('curriculum_levels').insert([
            {
              curriculum_id: selectedCurriculumId,
              title: buildLocalizedTitle(null, cleanTitle, normalizedLang),
              order_index: nextOrder,
              passing_score: parsedPassing,
            },
          ]);

          if (error) throw error;
          await fetchCurriculumDetails(selectedCurriculumId);
          setDataVersion((v) => v + 1);
          showSuccess(
            translate('curriculum.messages.levelCreated', 'تم إضافة المستوى بنجاح.')
          );
          return true;
        }

        if (mode === 'rename' && levelId) {
          const targetLvl = levels.find((l) => l.id === levelId);
          const updatedTitleJson = buildLocalizedTitle(
            targetLvl?.title,
            cleanTitle,
            normalizedLang
          );

          const { error } = await supabase
            .from('curriculum_levels')
            .update({
              title: updatedTitleJson,
              passing_score: parsedPassing,
            })
            .eq('id', levelId);

          if (error) throw error;
          await fetchCurriculumDetails(selectedCurriculumId);
          setDataVersion((v) => v + 1);
          showSuccess(
            translate('curriculum.messages.levelRenamed', 'تم تعديل المستوى بنجاح.')
          );
          return true;
        }

        return false;
      } catch (err: any) {
        console.error('Error saving level:', err);
        showError(
          translate('curriculum.errors.saveLevelFailed', 'تعذر حفظ بيانات المستوى.')
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [
      selectedCurriculumId,
      saving,
      clearFeedback,
      levels,
      normalizedLang,
      fetchCurriculumDetails,
      showSuccess,
      translate,
      showError,
    ]
  );

  const deleteLevel = useCallback(
    async (level: any) => {
      if (!level?.id || saving) return;
      setSaving(true);
      clearFeedback();
      try {
        const { error } = await supabase
          .from('curriculum_levels')
          .delete()
          .eq('id', level.id);

        if (error) throw error;
        await fetchCurriculumDetails(selectedCurriculumId);
        setDataVersion((v) => v + 1);
        showSuccess(
          translate('curriculum.messages.levelDeleted', 'تم حذف المستوى بنجاح.')
        );
      } catch (err: any) {
        console.error('Error deleting level:', err);
        showError(
          translate('curriculum.errors.deleteLevelFailed', 'تعذر حذف المستوى.')
        );
      } finally {
        setSaving(false);
      }
    },
    [
      saving,
      clearFeedback,
      fetchCurriculumDetails,
      selectedCurriculumId,
      showSuccess,
      translate,
      showError,
    ]
  );

  const reorderLevel = useCallback(
    async (levelIdx: number, direction: 'up' | 'down') => {
      const swapIdx = direction === 'up' ? levelIdx - 1 : levelIdx + 1;
      if (swapIdx < 0 || swapIdx >= levels.length || saving) return;

      setSaving(true);
      clearFeedback();
      try {
        const reordered = [...levels];
        const [moved] = reordered.splice(levelIdx, 1);
        reordered.splice(swapIdx, 0, moved);

        await applyReorderOffsetAndFinal(
          'curriculum_levels',
          reordered.map((lvl) => lvl.id)
        );

        await fetchCurriculumDetails(selectedCurriculumId);
        setDataVersion((v) => v + 1);
        showSuccess(
          translate('curriculum.messages.levelsReordered', 'تم تحديث ترتيب المستويات.')
        );
      } catch (err: any) {
        console.error('Error reordering levels:', err);
        showError(
          translate('curriculum.errors.reorderFailed', 'تعذر إعادة ترتيب المستويات.')
        );
      } finally {
        setSaving(false);
      }
    },
    [
      levels,
      saving,
      clearFeedback,
      fetchCurriculumDetails,
      selectedCurriculumId,
      showSuccess,
      translate,
      showError,
    ]
  );

  const saveItem = useCallback(
    async (form: CurriculumItemFormValues): Promise<boolean> => {
      const cleanTitle = (form?.titleText || '').trim();
      if (!cleanTitle || !form?.level_id || saving) return false;

      const fromAyah = parseNullableInt(form.from_ayah);
      const toAyah = parseNullableInt(form.to_ayah);
      const fromPage = parseNullableInt(form.from_page);
      const toPage = parseNullableInt(form.to_page);

      if (fromAyah !== null && toAyah !== null && toAyah < fromAyah) {
        showError(
          translate(
            'curriculum.errors.invalidAyahRange',
            'رقم آية النهاية يجب أن يكون أكبر من أو يساوي آية البداية.'
          )
        );
        return false;
      }

      if (fromPage !== null && toPage !== null && toPage < fromPage) {
        showError(
          translate(
            'curriculum.errors.invalidPageRange',
            'رقم صفحة النهاية يجب أن يكون أكبر من أو يساوي صفحة البداية.'
          )
        );
        return false;
      }

      setSaving(true);
      clearFeedback();
      try {
        const targetLevel = levels.find((l) => l.id === form.level_id);
        const existingItem = targetLevel?.items?.find((it: any) => it.id === form.id);

        const payload = {
          level_id: form.level_id,
          title: buildLocalizedTitle(existingItem?.title, cleanTitle, normalizedLang),
          item_type: (form.item_type || '').trim() || 'lesson',
          content_type: (form.content_type || '').trim() || 'quran',
          surah_number: parseNullableInt(form.surah_number),
          from_ayah: fromAyah,
          to_ayah: toAyah,
          book_name: (form.book_name || '').trim() || null,
          chapter_number: parseNullableInt(form.chapter_number),
          from_page: fromPage,
          to_page: toPage,
          estimated_duration: parseNullableInt(form.estimated_duration),
        };

        if (form.id) {
          const { error } = await supabase
            .from('curriculum_items')
            .update(payload)
            .eq('id', form.id);

          if (error) throw error;
          showSuccess(
            translate('curriculum.messages.itemUpdated', 'تم تحديث عنصر المنهج بنجاح.')
          );
        } else {
          const currentItems = targetLevel?.items || [];
          const nextOrder =
            currentItems.reduce(
              (maxVal: number, it: any) => Math.max(maxVal, Number(it.order_index) || 0),
              0
            ) + 1;

          const { error } = await supabase
            .from('curriculum_items')
            .insert([{ ...payload, order_index: nextOrder }]);

          if (error) throw error;
          showSuccess(
            translate('curriculum.messages.itemCreated', 'تم إضافة عنصر المنهج بنجاح.')
          );
        }

        await fetchCurriculumDetails(selectedCurriculumId);
        setDataVersion((v) => v + 1);
        return true;
      } catch (err: any) {
        console.error('Error saving item:', err);
        showError(
          translate('curriculum.errors.saveItemFailed', 'تعذر حفظ عنصر المنهج.')
        );
        return false;
      } finally {
        setSaving(false);
      }
    },
    [
      saving,
      clearFeedback,
      levels,
      normalizedLang,
      showSuccess,
      translate,
      fetchCurriculumDetails,
      selectedCurriculumId,
      showError,
    ]
  );

  const deleteItem = useCallback(
    async (item: any) => {
      if (!item?.id || saving) return;
      setSaving(true);
      clearFeedback();
      try {
        const { error } = await supabase
          .from('curriculum_items')
          .delete()
          .eq('id', item.id);

        if (error) throw error;
        await fetchCurriculumDetails(selectedCurriculumId);
        setDataVersion((v) => v + 1);
        showSuccess(
          translate('curriculum.messages.itemDeleted', 'تم حذف عنصر المنهج بنجاح.')
        );
      } catch (err: any) {
        console.error('Error deleting item:', err);
        showError(
          translate('curriculum.errors.deleteItemFailed', 'تعذر حذف عنصر المنهج.')
        );
      } finally {
        setSaving(false);
      }
    },
    [
      saving,
      clearFeedback,
      fetchCurriculumDetails,
      selectedCurriculumId,
      showSuccess,
      translate,
      showError,
    ]
  );

  const reorderItem = useCallback(
    async (level: any, itemIdx: number, direction: 'up' | 'down') => {
      const items = Array.isArray(level?.items) ? [...level.items] : [];
      const swapIdx = direction === 'up' ? itemIdx - 1 : itemIdx + 1;
      if (swapIdx < 0 || swapIdx >= items.length || saving) return;

      setSaving(true);
      clearFeedback();
      try {
        const reordered = [...items];
        const [moved] = reordered.splice(itemIdx, 1);
        reordered.splice(swapIdx, 0, moved);

        await applyReorderOffsetAndFinal(
          'curriculum_items',
          reordered.map((it) => it.id)
        );

        await fetchCurriculumDetails(selectedCurriculumId);
        setDataVersion((v) => v + 1);
        showSuccess(
          translate('curriculum.messages.itemsReordered', 'تم تحديث ترتيب العناصر.')
        );
      } catch (err: any) {
        console.error('Error reordering items:', err);
        showError(
          translate('curriculum.errors.reorderFailed', 'تعذر إعادة ترتيب العناصر.')
        );
      } finally {
        setSaving(false);
      }
    },
    [
      saving,
      clearFeedback,
      fetchCurriculumDetails,
      selectedCurriculumId,
      showSuccess,
      translate,
      showError,
    ]
  );

  return {
    curricula,
    selectedCurriculumId,
    activeCurriculum,
    levels,
    loading,
    saving,
    openingFile,
    dataVersion,
    feedback,
    clearFeedback,
    showError,
    selectCurriculum,
    loadAllCurricula,
    openCurriculumFile,
    saveCurriculum,
    toggleActiveCurriculum,
    deleteCurriculum,
    saveLevel,
    deleteLevel,
    reorderLevel,
    saveItem,
    deleteItem,
    reorderItem,
  };
}
