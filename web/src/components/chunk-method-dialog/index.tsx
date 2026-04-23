import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { DocumentParserType } from '@/constants/knowledge';
import { IModalProps } from '@/interfaces/common';
import { IParserConfig } from '@/interfaces/database/document';
import { MetadataType } from '@/pages/dataset/components/metedata/constant';
import {
  AutoMetadata,
  ChunkMethodItem,
  EnableTocToggle,
  ImageContextWindow,
} from '@/pages/dataset/dataset-setting/configuration/common-item';
import { zodResolver } from '@hookform/resolvers/zod';
import omit from 'lodash/omit';
import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  AutoKeywordsFormField,
  AutoQuestionsFormField,
} from '../auto-keywords-form-field';
import { ChildrenDelimiterForm } from '../children-delimiter-form';
import { DelimiterFormField } from '../delimiter-form-field';
import { EntityTypesFormField } from '../entity-types-form-field';
import { ExcelToHtmlFormField } from '../excel-to-html-form-field';
import { LayoutRecognizeFormField } from '../layout-recognize-form-field';
import { MaxTokenNumberFormField } from '../max-token-number-from-field';
import { MinerUOptionsFormField } from '../mineru-options-form-field';
import { ButtonLoading } from '../ui/button';
import { Input } from '../ui/input';
import { DynamicPageRange } from './dynamic-page-range';
import { useShowAutoKeywords } from './hooks';
import {
  useDefaultParserValues,
  useFillDefaultValueOnMount,
} from './use-default-parser-values';

const FormId = 'ChunkMethodDialogForm';

interface IParserConfigFormData {
  parser_id: string;
  parser_config: {
    task_page_size?: number;
    layout_recognize?: string;
    chunk_token_num?: number;
    delimiter?: string;
    enable_children?: boolean;
    children_delimiter?: string;
    auto_keywords?: number;
    auto_questions?: number;
    html4excel?: boolean;
    toc_extraction?: boolean;
    image_table_context_window?: number;
    mineru_parse_method?: 'auto' | 'txt' | 'ocr';
    mineru_formula_enable?: boolean;
    mineru_table_enable?: boolean;
    mineru_lang?: string;
    entity_types?: string[];
    pages?: { from: number; to: number }[];
    metadata?: any;
    built_in_metadata?: { key?: string; type?: string }[];
    enable_metadata?: boolean;
  };
}

interface IProps extends IModalProps<{
  parser_id: string;
  parser_config: Record<string, any>;
}> {
  loading: boolean;
  parserId: string;
  parserConfig: IParserConfig;
  documentExtension: string;
  documentId: string;
}

const hidePagesChunkMethods = [
  DocumentParserType.Qa,
  DocumentParserType.Table,
  DocumentParserType.Picture,
  DocumentParserType.Resume,
  DocumentParserType.One,
  DocumentParserType.KnowledgeGraph,
];

export function ChunkMethodDialog({
  hideModal,
  onOk,
  parserId,
  documentExtension,
  visible,
  parserConfig,
  loading,
  documentId,
}: IProps) {
  const { t } = useTranslation();

  const defaultParserValues = useDefaultParserValues();

  const fillDefaultParserValue = useFillDefaultValueOnMount();

  const FormSchema = z.object({
    parser_id: z
      .string()
      .min(1, {
        message: t('common.pleaseSelect'),
      })
      .trim(),
    parser_config: z.object({
      task_page_size: z.coerce.number().optional(),
      layout_recognize: z.string().optional(),
      chunk_token_num: z.coerce.number().optional(),
      delimiter: z.string().optional(),
      enable_children: z.boolean().optional(),
      children_delimiter: z.string().optional(),
      auto_keywords: z.coerce.number().optional(),
      auto_questions: z.coerce.number().optional(),
      html4excel: z.boolean().optional(),
      toc_extraction: z.boolean().optional(),
      image_table_context_window: z.coerce.number().optional(),
      mineru_parse_method: z.enum(['auto', 'txt', 'ocr']).optional(),
      mineru_formula_enable: z.boolean().optional(),
      mineru_table_enable: z.boolean().optional(),
      mineru_lang: z.string().optional(),
      entity_types: z.array(z.string()).optional(),
      pages: z
        .array(z.object({ from: z.coerce.number(), to: z.coerce.number() }))
        .optional(),
      metadata: z.any().optional(),
      built_in_metadata: z
        .array(
          z.object({
            key: z.string().optional(),
            type: z.string().optional(),
          }),
        )
        .optional(),
      enable_metadata: z.boolean().optional(),
    }),
  });

  const form = useForm<z.infer<typeof FormSchema>>({
    resolver: zodResolver(FormSchema),
    defaultValues: {
      parser_id: parserId || '',
      parser_config: defaultParserValues,
    },
  });

  const layoutRecognize = useWatch({
    name: 'parser_config.layout_recognize',
    control: form.control,
  });

  const selectedTag = useWatch({
    name: 'parser_id',
    control: form.control,
  });
  const isMineruSelected =
    selectedTag?.toLowerCase().includes('mineru') ||
    layoutRecognize?.toLowerCase?.()?.includes('mineru');

  const isPdf = documentExtension === 'pdf';

  const showPages = useMemo(() => {
    return isPdf && hidePagesChunkMethods.every((x) => x !== selectedTag);
  }, [selectedTag, isPdf]);

  const showOne = useMemo(() => {
    return (
      isPdf &&
      hidePagesChunkMethods
        .filter((x) => x !== DocumentParserType.One)
        .every((x) => x !== selectedTag)
    );
  }, [selectedTag, isPdf]);

  const showMaxTokenNumber =
    selectedTag === DocumentParserType.Naive ||
    selectedTag === DocumentParserType.KnowledgeGraph;

  const showEntityTypes = selectedTag === DocumentParserType.KnowledgeGraph;

  const showExcelToHtml =
    selectedTag === DocumentParserType.Naive && documentExtension === 'xlsx';

  const showAutoKeywords = useShowAutoKeywords();

  async function onSubmit(data: z.infer<typeof FormSchema>) {
    const cfg = data.parser_config;
    const imageTableContextWindow = Number(
      cfg?.image_table_context_window || 0,
    );
    const nextData: IParserConfigFormData = {
      parser_id: data.parser_id,
      parser_config: {
        ...cfg,
        image_table_context_window: imageTableContextWindow,
        image_context_size: imageTableContextWindow,
        table_context_size: imageTableContextWindow,
        children_delimiter: cfg.enable_children ? cfg.children_delimiter : '',
        pages: cfg?.pages?.map((x) => [x.from, x.to]) ?? [],
      },
    };
    const ret = await onOk?.(nextData);
    if (ret) {
      hideModal?.();
    }
  }

  useEffect(() => {
    if (visible) {
      const pages =
        parserConfig?.pages?.map((x) => ({ from: x[0], to: x[1] })) ?? [];
      form.reset({
        parser_id: parserId || '',
        parser_config: fillDefaultParserValue({
          pages: pages.length > 0 ? pages : [{ from: 1, to: 1024 }],
          ...omit(parserConfig, 'pages'),
          image_table_context_window:
            parserConfig?.image_table_context_window ??
            parserConfig?.image_context_size ??
            parserConfig?.table_context_size,
        }),
      });
    }
  }, [
    fillDefaultParserValue,
    form,
    parserConfig,
    parserId,
    visible,
  ]);

  return (
    <Dialog open onOpenChange={hideModal}>
      <DialogContent className="max-w-[50vw] text-text-primary">
        <DialogHeader>
          <DialogTitle>{t('knowledgeDetails.chunkMethod')}</DialogTitle>
        </DialogHeader>

        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            className="space-y-6 max-h-[70vh] overflow-auto -mx-6 px-10 py-5"
            id={FormId}
          >
            <div className="space-y-6">
              <ChunkMethodItem />

              {showPages && <DynamicPageRange />}

              {showPages && layoutRecognize && (
                <FormField
                  control={form.control}
                  name="parser_config.task_page_size"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel
                        tooltip={t('knowledgeDetails.taskPageSizeTip')}
                      >
                        {t('knowledgeDetails.taskPageSize')}
                      </FormLabel>
                      <FormControl>
                        <Input {...field} type={'number'} min={1} max={128} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}
            </div>

            <div className="space-y-6 border-t-0.5 border-border-button pt-6 empty:hidden">
              {showOne && (
                <>
                  <LayoutRecognizeFormField showMineruOptions={false} />
                  {isMineruSelected && <MinerUOptionsFormField />}
                </>
              )}

              {showMaxTokenNumber && (
                <>
                  <MaxTokenNumberFormField
                    max={
                      selectedTag === DocumentParserType.KnowledgeGraph
                        ? 8192 * 2
                        : 2048
                    }
                  />
                  <DelimiterFormField />
                  <ChildrenDelimiterForm />
                </>
              )}
            </div>

            <div className="space-y-6 border-t-0.5 border-border-button pt-6 empty:hidden">
              {selectedTag === DocumentParserType.Naive && (
                <>
                  <EnableTocToggle />
                  <ImageContextWindow />
                </>
              )}

              {showAutoKeywords(selectedTag) && (
                <>
                  <AutoMetadata
                    type={MetadataType.SingleFileSetting}
                    otherData={{ documentId }}
                  />
                  <AutoKeywordsFormField></AutoKeywordsFormField>
                  <AutoQuestionsFormField></AutoQuestionsFormField>
                </>
              )}

              {showExcelToHtml && (
                <ExcelToHtmlFormField></ExcelToHtmlFormField>
              )}
            </div>

            <div className="space-y-6 border-t-0.5 border-border-button pt-6 empty:hidden">
              {showEntityTypes && <EntityTypesFormField />}
            </div>
          </form>
        </Form>
        <DialogFooter>
          <ButtonLoading type="submit" form={FormId} loading={loading}>
            {t('common.save')}
          </ButtonLoading>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
