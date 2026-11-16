import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading1,
  Heading2,
  Heading3,
  Pilcrow,
  List,
  ListOrdered,
  Quote,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Link as LinkIcon,
  Unlink,
  Image as ImageIcon,
  Table as TableIcon,
  Undo2,
  Redo2,
  Code2,
  RemoveFormatting,
  Upload,
} from 'lucide-react';
import { adminApi } from '../../api/adminApi';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}

export default function RichTextEditor({
  value,
  onChange,
  placeholder = 'Write your rich blog article content here...',
  minHeight = '360px',
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isHtmlMode, setIsHtmlMode] = useState(false);
  const [htmlSource, setHtmlSource] = useState(value || '');
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkText, setLinkText] = useState('');
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageUrl, setImageUrl] = useState('');
  const [imageAlt, setImageAlt] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [savedSelection, setSavedSelection] = useState<Range | null>(null);

  // Sync initial and external value changes into editor
  useEffect(() => {
    if (editorRef.current && !isHtmlMode) {
      if (editorRef.current.innerHTML !== value) {
        editorRef.current.innerHTML = value || '';
      }
    }
    setHtmlSource(value || '');
  }, [value, isHtmlMode]);

  // Execute formatting command on contentEditable
  const execCmd = (command: string, value: string | undefined = undefined) => {
    if (isHtmlMode) return;
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    handleContentChange();
  };

  const handleContentChange = useCallback(() => {
    if (!editorRef.current) return;
    const currentHtml = editorRef.current.innerHTML;
    onChange(currentHtml);
    setHtmlSource(currentHtml);
  }, [onChange]);

  // Save current selection for modals (link, image)
  const saveCurrentSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      setSavedSelection(sel.getRangeAt(0).cloneRange());
    }
  };

  const restoreSelection = () => {
    if (savedSelection) {
      const sel = window.getSelection();
      if (sel) {
        sel.removeAllRanges();
        sel.addRange(savedSelection);
      }
    }
  };

  // Link handling
  const openLinkDialog = () => {
    saveCurrentSelection();
    const sel = window.getSelection();
    const selectedText = sel ? sel.toString() : '';
    setLinkText(selectedText);
    setLinkUrl('');
    setShowLinkModal(true);
  };

  const applyLink = () => {
    restoreSelection();
    if (linkUrl.trim()) {
      const formattedUrl = /^https?:\/\//i.test(linkUrl) ? linkUrl : `https://${linkUrl.trim()}`;
      if (linkText && savedSelection && savedSelection.collapsed) {
        const a = `<a href="${formattedUrl}" target="_blank" rel="noopener noreferrer" class="text-[#00A389] hover:underline font-semibold">${linkText}</a>`;
        document.execCommand('insertHTML', false, a);
      } else {
        document.execCommand('createLink', false, formattedUrl);
      }
      handleContentChange();
    }
    setShowLinkModal(false);
    setLinkUrl('');
    setLinkText('');
  };

  const removeLink = () => {
    execCmd('unlink');
  };

  // Image handling
  const openImageDialog = () => {
    saveCurrentSelection();
    setImageUrl('');
    setImageAlt('');
    setShowImageModal(true);
  };

  const applyImage = (urlToInsert?: string) => {
    const url = urlToInsert || imageUrl;
    if (url.trim()) {
      restoreSelection();
      const alt = imageAlt.trim() || 'Blog illustrative image';
      const imgHtml = `
        <figure class="my-6 block text-center">
          <img src="${url.trim()}" alt="${alt}" class="w-full max-h-[500px] object-cover rounded-2xl shadow-sm border border-slate-200 mx-auto" />
          ${imageAlt ? `<figcaption class="text-xs text-slate-500 mt-2 italic">${alt}</figcaption>` : ''}
        </figure>
        <p><br/></p>
      `;
      editorRef.current?.focus();
      document.execCommand('insertHTML', false, imgHtml);
      handleContentChange();
    }
    setShowImageModal(false);
    setImageUrl('');
    setImageAlt('');
  };

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingImage(true);
      const uploadedUrl = await adminApi.uploadBlogImage(file);
      setImageUrl(uploadedUrl);
      applyImage(uploadedUrl);
    } catch (err: any) {
      alert(err?.message || 'Failed to upload image');
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Insert Table
  const insertTable = () => {
    saveCurrentSelection();
    const tableHtml = `
      <div class="overflow-x-auto my-6">
        <table class="w-full text-left text-xs border-collapse border border-slate-200 rounded-xl">
          <thead>
            <tr class="bg-slate-100/90 text-slate-700 font-bold border-b border-slate-200">
              <th class="p-3 border border-slate-200">Header 1</th>
              <th class="p-3 border border-slate-200">Header 2</th>
              <th class="p-3 border border-slate-200">Header 3</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="p-3 border border-slate-200">Row 1 Item 1</td>
              <td class="p-3 border border-slate-200">Row 1 Item 2</td>
              <td class="p-3 border border-slate-200">Row 1 Item 3</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="p-3 border border-slate-200">Row 2 Item 1</td>
              <td class="p-3 border border-slate-200">Row 2 Item 2</td>
              <td class="p-3 border border-slate-200">Row 2 Item 3</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p><br/></p>
    `;
    restoreSelection();
    editorRef.current?.focus();
    document.execCommand('insertHTML', false, tableHtml);
    handleContentChange();
  };

  // Word & character stats
  const cleanText = (value || '').replace(/<[^>]*>?/gm, ' ').trim();
  const wordCount = cleanText ? cleanText.split(/\s+/).filter(Boolean).length : 0;
  const charCount = cleanText.length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  return (
    <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-white shadow-2xs focus-within:border-[#00A389] transition-colors">
      {/* 1. TOP FORMATTING TOOLBAR */}
      <div className="flex flex-wrap items-center gap-1 p-2 bg-slate-50 border-b border-slate-200/80 text-slate-700 text-xs">
        {/* Undo / Redo */}
        <div className="flex items-center space-x-0.5 pr-1.5 border-r border-slate-200">
          <button
            type="button"
            onClick={() => execCmd('undo')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('redo')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors"
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Headings */}
        <div className="flex items-center space-x-0.5 px-1.5 border-r border-slate-200">
          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<h1>')}
            className="px-2 py-1 rounded-lg font-black hover:bg-slate-200 text-slate-700 transition-colors flex items-center space-x-0.5"
            title="Heading 1"
          >
            <Heading1 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<h2>')}
            className="px-2 py-1 rounded-lg font-bold hover:bg-slate-200 text-slate-700 transition-colors flex items-center space-x-0.5"
            title="Heading 2"
          >
            <Heading2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<h3>')}
            className="px-2 py-1 rounded-lg font-bold hover:bg-slate-200 text-slate-700 transition-colors flex items-center space-x-0.5"
            title="Heading 3"
          >
            <Heading3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<p>')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Normal Paragraph"
          >
            <Pilcrow className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Inline Formatting */}
        <div className="flex items-center space-x-0.5 px-1.5 border-r border-slate-200">
          <button
            type="button"
            onClick={() => execCmd('bold')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Bold (Ctrl+B)"
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('italic')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Italic (Ctrl+I)"
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('underline')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Underline (Ctrl+U)"
          >
            <Underline className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('strikeThrough')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Strikethrough"
          >
            <Strikethrough className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Alignment */}
        <div className="flex items-center space-x-0.5 px-1.5 border-r border-slate-200">
          <button
            type="button"
            onClick={() => execCmd('justifyLeft')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Align Left"
          >
            <AlignLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyCenter')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Align Center"
          >
            <AlignCenter className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyRight')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Align Right"
          >
            <AlignRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('justifyFull')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Justify"
          >
            <AlignJustify className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Lists & Quotes */}
        <div className="flex items-center space-x-0.5 px-1.5 border-r border-slate-200">
          <button
            type="button"
            onClick={() => execCmd('insertUnorderedList')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Bullet List"
          >
            <List className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('insertOrderedList')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Numbered List"
          >
            <ListOrdered className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => execCmd('formatBlock', '<blockquote>')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Blockquote"
          >
            <Quote className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Links, Media, Tables */}
        <div className="flex items-center space-x-0.5 px-1.5 border-r border-slate-200">
          <button
            type="button"
            onClick={openLinkDialog}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Insert Link"
          >
            <LinkIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={removeLink}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Remove Link"
          >
            <Unlink className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={openImageDialog}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Insert Image"
          >
            <ImageIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={insertTable}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-700 transition-colors"
            title="Insert Responsive Table"
          >
            <TableIcon className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Clear & HTML Source Toggle */}
        <div className="flex items-center space-x-1 pl-1.5 ml-auto">
          <button
            type="button"
            onClick={() => execCmd('removeFormat')}
            className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500 hover:text-slate-800 transition-colors"
            title="Clear Formatting"
          >
            <RemoveFormatting className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (isHtmlMode) {
                // Switching from HTML source to visual mode
                onChange(htmlSource);
              } else {
                setHtmlSource(editorRef.current?.innerHTML || '');
              }
              setIsHtmlMode(!isHtmlMode);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center space-x-1 transition-colors ${
              isHtmlMode
                ? 'bg-[#00A389] text-white'
                : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'
            }`}
            title="Toggle Raw HTML Source Code"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{isHtmlMode ? 'Visual Editor' : 'HTML Code'}</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN EDITABLE AREA */}
      <div className="relative">
        {isHtmlMode ? (
          <textarea
            value={htmlSource}
            onChange={(e) => {
              setHtmlSource(e.target.value);
              onChange(e.target.value);
            }}
            className="w-full p-4 font-mono text-xs text-slate-800 bg-slate-900 text-slate-100 outline-none resize-y"
            style={{ minHeight }}
            placeholder="Enter or edit raw HTML content here..."
          />
        ) : (
          <div
            ref={editorRef}
            contentEditable
            onInput={handleContentChange}
            onBlur={handleContentChange}
            style={{ minHeight }}
            data-placeholder={placeholder}
            className="p-5 text-sm text-slate-800 leading-relaxed outline-none focus:outline-none prose prose-slate max-w-none overflow-y-auto"
          />
        )}
      </div>

      {/* 3. BOTTOM STATS BAR */}
      <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between text-[11px] text-slate-500 font-medium">
        <div className="flex items-center space-x-4">
          <span>Words: <strong className="text-slate-800 font-bold">{wordCount}</strong></span>
          <span>Characters: <strong className="text-slate-800 font-bold">{charCount}</strong></span>
          <span>Reading Time: <strong className="text-slate-800 font-bold">~{readingTime} min</strong></span>
        </div>
        <div className="text-slate-400">
          Tip: Highlight text to apply formatting or use standard shortcuts (Ctrl+B, Ctrl+I, Ctrl+Z)
        </div>
      </div>

      {/* LINK INSERTION MODAL */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <LinkIcon className="h-4 w-4 text-[#00A389]" />
              <span>Insert Web Hyperlink</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Display Text (optional)</label>
                <input
                  type="text"
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="e.g. Learn more about GYMON day passes"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Destination URL (required)</label>
                <input
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://example.com/page"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#00A389]"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={applyLink}
                disabled={!linkUrl.trim()}
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-50"
              >
                Insert Link
              </button>
            </div>
          </div>
        </div>
      )}

      {/* IMAGE INSERTION MODAL */}
      {showImageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            <h3 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <ImageIcon className="h-4 w-4 text-[#00A389]" />
              <span>Insert Content Image</span>
            </h3>

            <div className="space-y-3.5 text-xs">
              {/* Option 1: File Upload */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Upload from Computer</label>
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 hover:border-[#00A389] rounded-xl p-4 cursor-pointer bg-slate-50 hover:bg-teal-50/30 transition-colors">
                  <Upload className="h-6 w-6 text-slate-400 mb-1" />
                  <span className="font-semibold text-slate-700 text-xs">
                    {isUploadingImage ? 'Uploading image...' : 'Click to select image file'}
                  </span>
                  <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, WebP up to 10MB</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileUpload}
                    className="hidden"
                    disabled={isUploadingImage}
                  />
                </label>
              </div>

              <div className="relative flex py-1 items-center">
                <div className="flex-grow border-t border-slate-200"></div>
                <span className="flex-shrink mx-2 text-[10px] font-bold text-slate-400 uppercase">Or via URL</span>
                <div className="flex-grow border-t border-slate-200"></div>
              </div>

              {/* Option 2: Image URL */}
              <div>
                <label className="block font-bold text-slate-700 mb-1">Image Web Address (URL)</label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#00A389]"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Image Alt Text (for SEO & Accessibility)</label>
                <input
                  type="text"
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  placeholder="e.g. Athlete practicing deadlifts with barbell"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-[#00A389]"
                />
              </div>

              {imageUrl && (
                <div className="w-full h-32 rounded-xl overflow-hidden border border-slate-200 relative bg-slate-50">
                  <img src={imageUrl} alt="Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-end space-x-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowImageModal(false)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => applyImage()}
                disabled={!imageUrl.trim() || isUploadingImage}
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-[#00A389] hover:bg-[#008f77] disabled:opacity-50"
              >
                Insert Into Article
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

