import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { 
  Bold, 
  Italic, 
  Underline,
  List,
  ListOrdered,
  Link,
  Image,
  Quote,
  Heading2,
  Heading3,
  Eye,
  EyeOff
} from "lucide-react";

interface BlogEditorProps {
  title: string;
  excerpt: string;
  content: string;
  onTitleChange: (title: string) => void;
  onExcerptChange: (excerpt: string) => void;
  onContentChange: (content: string) => void;
  placeholder?: string;
  className?: string;
}

export function BlogEditor({
  title,
  excerpt,
  content,
  onTitleChange,
  onExcerptChange,
  onContentChange,
  placeholder = "Write your blog post content here...",
  className
}: BlogEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isPreview, setIsPreview] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Track content changes to avoid unnecessary updates
  const [editorContent, setEditorContent] = useState(content);
  
  // Update editor content when switching modes or external content changes
  React.useEffect(() => {
    console.log('BlogEditor useEffect - content prop:', content?.substring(0, 100));
    console.log('BlogEditor useEffect - editorContent state:', editorContent?.substring(0, 100));
    
    if (editorRef.current) {
      if (!isPreview) {
        // Only update if content is significantly different to avoid cursor jumping
        const currentContent = editorRef.current.innerHTML;
        console.log('BlogEditor useEffect - current editor content:', currentContent?.substring(0, 100));
        
        // Always update on initial load or when content prop changes significantly
        if (content !== currentContent && (content !== editorContent || editorContent === '' || content)) {
          console.log('BlogEditor - Updating editor content from:', currentContent?.substring(0, 50), 'to:', content?.substring(0, 50));
          // Save cursor position
          const selection = window.getSelection();
          const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
          let cursorOffset = 0;
          
          if (range) {
            const preCaretRange = range.cloneRange();
            preCaretRange.selectNodeContents(editorRef.current);
            preCaretRange.setEnd(range.endContainer, range.endOffset);
            cursorOffset = preCaretRange.toString().length;
          }
          
          // Update content
          editorRef.current.innerHTML = content || '';
          setEditorContent(content || '');
          
          // Restore cursor position
          if (cursorOffset > 0) {
            try {
              const textNodes: Text[] = [];
              const walker = document.createTreeWalker(
                editorRef.current,
                NodeFilter.SHOW_TEXT,
                null
              );
              
              let node;
              while (node = walker.nextNode()) {
                textNodes.push(node as Text);
              }
              
              let currentOffset = 0;
              for (const textNode of textNodes) {
                const nodeLength = textNode.textContent?.length || 0;
                if (currentOffset + nodeLength >= cursorOffset) {
                  const newRange = document.createRange();
                  const offsetInNode = Math.min(cursorOffset - currentOffset, nodeLength);
                  newRange.setStart(textNode, offsetInNode);
                  newRange.setEnd(textNode, offsetInNode);
                  
                  const newSelection = window.getSelection();
                  newSelection?.removeAllRanges();
                  newSelection?.addRange(newRange);
                  break;
                }
                currentOffset += nodeLength;
              }
            } catch (e) {
              // Fallback: place cursor at end
              const newRange = document.createRange();
              newRange.selectNodeContents(editorRef.current);
              newRange.collapse(false);
              const newSelection = window.getSelection();
              newSelection?.removeAllRanges();
              newSelection?.addRange(newRange);
            }
          }
        }
      }
    }
  }, [content, isPreview, editorContent]);

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleContentChange();
  };

  const handleContentChange = () => {
    if (editorRef.current && !isPreview) {
      const newContent = editorRef.current.innerHTML;
      // Only update if content actually changed to avoid infinite loops
      if (newContent !== editorContent) {
        setEditorContent(newContent);
        onContentChange(newContent);
      }
    }
  };

  const isCommandActive = (command: string): boolean => {
    return document.queryCommandState(command);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    // Handle keyboard shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'b':
          e.preventDefault();
          execCommand('bold');
          break;
        case 'i':
          e.preventDefault();
          execCommand('italic');
          break;
        case 'u':
          e.preventDefault();
          execCommand('underline');
          break;
      }
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      console.log(`Starting blog image upload: ${file.name}, size: ${file.size} bytes`);
      
      const formData = new FormData();
      formData.append('image', file);

      // Get auth token from Supabase session
      const session = JSON.parse(localStorage.getItem('sb-xcveowawyurxedgyfpni-auth-token') || '{}');
      const accessToken = session?.access_token;

      const response = await fetch('/api/uploads/blog-images', {
        method: 'POST',
        body: formData,
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || `Upload failed: ${response.statusText}`);
      }

      const result = await response.json();
      console.log(`Blog image uploaded successfully: ${result.url}`);
      
      // Insert image on a new line within the text editor content
      if (editorRef.current) {
        const selection = window.getSelection();
        const range = selection?.rangeCount ? selection.getRangeAt(0) : null;
        
        // Create the image HTML to insert
        const imageHtml = `<p><img src="${result.url}" alt="${file.name}" style="max-width: 100%; height: auto; display: block; margin: 10px 0; border-radius: 8px;" data-filename="${result.fileName}" data-size="${result.size}"></p><p><br></p>`;
        
        if (range) {
          // Insert at current cursor position
          range.deleteContents();
          
          // Create a temporary div to parse the HTML
          const tempDiv = document.createElement('div');
          tempDiv.innerHTML = imageHtml;
          
          // Insert each node from the temp div
          const fragment = document.createDocumentFragment();
          while (tempDiv.firstChild) {
            fragment.appendChild(tempDiv.firstChild);
          }
          
          range.insertNode(fragment);
          
          // Move cursor to the new empty paragraph after the image
          const newRange = document.createRange();
          const lastNode = fragment.lastChild;
          if (lastNode) {
            newRange.setStart(lastNode, 0);
            newRange.collapse(true);
            selection?.removeAllRanges();
            selection?.addRange(newRange);
          }
        } else {
          // No selection, append to end of editor content
          const currentContent = editorRef.current.innerHTML;
          editorRef.current.innerHTML = currentContent + imageHtml;
          
          // Place cursor at the end
          editorRef.current.focus();
          const newRange = document.createRange();
          const newSelection = window.getSelection();
          newRange.selectNodeContents(editorRef.current);
          newRange.collapse(false);
          newSelection?.removeAllRanges();
          newSelection?.addRange(newRange);
        }
        
        handleContentChange();
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error: any) {
      console.error('Error uploading blog image:', error);
      alert(`Failed to upload image: ${error?.message || 'Unknown error'}`);
    } finally {
      setUploading(false);
    }
  };

  const insertLink = () => {
    const url = prompt('Enter URL:');
    if (url) {
      execCommand('createLink', url);
    }
  };

  return (
    <div className={cn("space-y-6", className)}>
      {/* Title Card */}
      <div className="bg-card border rounded-lg p-6">
        <Label htmlFor="title" className="text-base font-medium">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Enter blog post title..."
          className="mt-2 text-lg font-semibold"
        />
      </div>

      {/* Excerpt Card */}
      <div className="bg-card border rounded-lg p-6">
        <Label htmlFor="excerpt" className="text-base font-medium">Excerpt</Label>
        <Textarea
          id="excerpt"
          value={excerpt}
          onChange={(e) => onExcerptChange(e.target.value)}
          placeholder="Brief description of your blog post..."
          rows={3}
          className="mt-2"
        />
      </div>

      {/* Content Editor Card */}
      <div className="bg-card border rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <Label className="text-base font-medium">Content</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (!isPreview && editorRef.current) {
                // Switching from edit to preview: save current content first
                const currentContent = editorRef.current.innerHTML;
                setEditorContent(currentContent);
                onContentChange(currentContent);
              }
              
              const newPreviewState = !isPreview;
              setIsPreview(newPreviewState);
              
              // When switching back to edit mode, restore content
              if (!newPreviewState && editorRef.current) {
                // Use setTimeout to ensure the DOM has updated
                setTimeout(() => {
                  if (editorRef.current) {
                    const contentToRestore = editorContent || content || '';
                    console.log('Restoring content to editor:', contentToRestore.substring(0, 100));
                    editorRef.current.innerHTML = contentToRestore;
                    
                    // Focus and place cursor at end
                    editorRef.current.focus();
                    const range = document.createRange();
                    const selection = window.getSelection();
                    range.selectNodeContents(editorRef.current);
                    range.collapse(false);
                    selection?.removeAllRanges();
                    selection?.addRange(range);
                  }
                }, 50);
              }
            }}
          >
            {isPreview ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
            {isPreview ? 'Edit' : 'Preview'}
          </Button>
        </div>

        <div className="border rounded-md relative">
          {!isPreview && (
            <>
              {/* Toolbar */}
              <div className="border-b p-2 flex items-center gap-1 flex-wrap bg-muted/30">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn("h-8 w-8 p-0", isCommandActive('bold') && "bg-accent")}
                  onClick={() => execCommand('bold')}
                  title="Bold (Ctrl+B)"
                >
                  <Bold className="h-4 w-4" />
                </Button>
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn("h-8 w-8 p-0", isCommandActive('italic') && "bg-accent")}
                  onClick={() => execCommand('italic')}
                  title="Italic (Ctrl+I)"
                >
                  <Italic className="h-4 w-4" />
                </Button>
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn("h-8 w-8 p-0", isCommandActive('underline') && "bg-accent")}
                  onClick={() => execCommand('underline')}
                  title="Underline (Ctrl+U)"
                >
                  <Underline className="h-4 w-4" />
                </Button>
                
                <div className="w-px h-6 bg-border mx-1" />

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2"
                  onClick={() => execCommand('formatBlock', 'h2')}
                  title="Heading 2"
                >
                  <Heading2 className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2"
                  onClick={() => execCommand('formatBlock', 'h3')}
                  title="Heading 3"
                >
                  <Heading3 className="h-4 w-4" />
                </Button>
                
                <div className="w-px h-6 bg-border mx-1" />
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn("h-8 w-8 p-0", isCommandActive('insertUnorderedList') && "bg-accent")}
                  onClick={() => execCommand('insertUnorderedList')}
                  title="Bullet List"
                >
                  <List className="h-4 w-4" />
                </Button>
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className={cn("h-8 w-8 p-0", isCommandActive('insertOrderedList') && "bg-accent")}
                  onClick={() => execCommand('insertOrderedList')}
                  title="Numbered List"
                >
                  <ListOrdered className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => execCommand('formatBlock', 'blockquote')}
                  title="Quote"
                >
                  <Quote className="h-4 w-4" />
                </Button>
                
                <div className="w-px h-6 bg-border mx-1" />
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={insertLink}
                  title="Insert Link"
                >
                  <Link className="h-4 w-4" />
                </Button>
                
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  title="Insert Image"
                >
                  <Image className="h-4 w-4" />
                </Button>

                {uploading && (
                  <span className="text-sm text-muted-foreground ml-2">
                    Uploading image...
                  </span>
                )}
              </div>
              
              {/* Editor */}
              <div
                ref={editorRef}
                contentEditable
                className={cn(
                  "min-h-[400px] p-4 focus:outline-none",
                  "prose prose-sm max-w-none",
                  "text-sm text-foreground",
                  !content && !isFocused && "text-muted-foreground"
                )}
                onInput={handleContentChange}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onKeyDown={handleKeyDown}
                suppressContentEditableWarning
                style={{ minHeight: '400px', outline: 'none' }}
              />
              
              {!content && !isFocused && (
                <div className="absolute top-[52px] left-4 text-muted-foreground text-sm pointer-events-none">
                  {placeholder}
                </div>
              )}
            </>
          )}

          {/* Preview Mode */}
          {isPreview && (
            <div className="min-h-[400px] p-4">
              <div 
                className="prose prose-sm max-w-none"
                dangerouslySetInnerHTML={{ __html: editorContent || content || '<p class="text-muted-foreground">No content to preview</p>' }}
              />
            </div>
          )}
          
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}