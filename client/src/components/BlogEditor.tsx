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

  React.useEffect(() => {
    if (editorRef.current && !isPreview) {
      editorRef.current.innerHTML = content;
    }
  }, [content, isPreview]);

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    handleContentChange();
  };

  const handleContentChange = () => {
    if (editorRef.current && !isPreview) {
      const newContent = editorRef.current.innerHTML;
      onContentChange(newContent);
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
      
      // Insert image on a new line in the editor
      if (editorRef.current) {
        // Create image element with proper styling
        const img = document.createElement('img');
        img.src = result.url;
        img.alt = file.name;
        img.style.maxWidth = '100%';
        img.style.height = 'auto';
        img.style.display = 'block';
        img.style.margin = '10px 0';
        img.style.borderRadius = '8px';
        img.setAttribute('data-filename', result.fileName);
        img.setAttribute('data-size', result.size.toString());
        
        // Create wrapper paragraph for the image
        const imgWrapper = document.createElement('p');
        imgWrapper.appendChild(img);
        
        // Get current selection or place at end
        const selection = window.getSelection();
        if (selection?.rangeCount) {
          const range = selection.getRangeAt(0);
          
          // Find the closest block element (p, div, etc.)
          let blockElement = range.commonAncestorContainer;
          while (blockElement && blockElement.nodeType !== Node.ELEMENT_NODE) {
            blockElement = blockElement.parentNode;
          }
          
          if (blockElement && blockElement !== editorRef.current) {
            // Insert after the current block element
            blockElement.parentNode?.insertBefore(imgWrapper, blockElement.nextSibling);
          } else {
            // Insert at the end of editor content
            editorRef.current.appendChild(imgWrapper);
          }
        } else {
          // No selection, append to end
          editorRef.current.appendChild(imgWrapper);
        }
        
        // Add a new empty paragraph after the image for continued editing
        const newParagraph = document.createElement('p');
        newParagraph.innerHTML = '<br>'; // Ensure the paragraph is visible
        imgWrapper.parentNode?.insertBefore(newParagraph, imgWrapper.nextSibling);
        
        // Place cursor in the new paragraph
        const newRange = document.createRange();
        const newSelection = window.getSelection();
        newRange.setStart(newParagraph, 0);
        newRange.collapse(true);
        newSelection?.removeAllRanges();
        newSelection?.addRange(newRange);
        
        handleContentChange();
      }

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }

    } catch (error) {
      console.error('Error uploading blog image:', error);
      alert(`Failed to upload image: ${error.message}`);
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
    <div className={cn("space-y-4", className)}>
      {/* Title Input */}
      <div>
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Enter blog post title..."
          className="text-lg font-semibold"
        />
      </div>

      {/* Excerpt Input */}
      <div>
        <Label htmlFor="excerpt">Excerpt</Label>
        <Textarea
          id="excerpt"
          value={excerpt}
          onChange={(e) => onExcerptChange(e.target.value)}
          placeholder="Brief description of your blog post..."
          rows={3}
        />
      </div>

      {/* Content Editor */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Content</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setIsPreview(!isPreview)}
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
                dangerouslySetInnerHTML={{ __html: content || '<p class="text-muted-foreground">No content to preview</p>' }}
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