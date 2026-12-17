// Chrome Bookmarks API types
export interface ChromeBookmark {
  id: string;
  parentId?: string;
  index?: number;
  url?: string;
  title: string;
  dateAdded?: number;
  dateGroupModified?: number;
  children?: ChromeBookmark[];
}

export interface BookmarkFolder {
  id: string;
  title: string;
  count: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  parentId: string;
  dateAdded?: number;
  index?: number;
  /** 所在文件夹路径（不含书签栏等根节点） */
  path?: string[];
}

export interface BookmarkGroup {
  folder: BookmarkFolder & { path: string[] };
  bookmarks: BookmarkItem[];
}
