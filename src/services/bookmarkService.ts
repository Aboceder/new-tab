import type { ChromeBookmark, BookmarkFolder, BookmarkItem } from '@/types/chrome-bookmarks';

// 声明全局chrome变量
declare const chrome: any;

export class BookmarkService {
  // 获取所有书签
  static async getAllBookmarks(): Promise<ChromeBookmark[]> {
    if (typeof chrome !== 'undefined' && chrome.bookmarks) {
      return new Promise((resolve) => {
        chrome.bookmarks.getTree((bookmarkTreeNodes: ChromeBookmark[]) => {
          resolve(bookmarkTreeNodes);
        });
      });
    }
    // 开发环境模拟数据
    return this.getMockBookmarks();
  }

  // 获取所有文件夹
  static async getAllFolders(bookmarks?: ChromeBookmark[]): Promise<BookmarkFolder[]> {
    const allBookmarks = bookmarks || await this.getAllBookmarks();
    const folders: BookmarkFolder[] = [];
    
    const extractFolders = (nodes: ChromeBookmark[]) => {
      nodes.forEach(node => {
        if (!node.url && node.children && node.children.length > 0) {
          // 跳过根节点和书签栏
          if (node.id !== '0' && node.title !== 'Bookmarks Bar' && node.title !== '书签栏') {
            folders.push({
              id: node.id,
              title: node.title || 'Untitled Folder',
              count: this.countBookmarks(node.children)
            });
          }
          extractFolders(node.children);
        }
      });
    };
    
    extractFolders(allBookmarks);
    return folders;
  }

  // 计算文件夹中的书签数量
  private static countBookmarks(nodes: ChromeBookmark[]): number {
    let count = 0;
    nodes.forEach(node => {
      if (node.url) {
        count++;
      } else if (node.children) {
        count += this.countBookmarks(node.children);
      }
    });
    return count;
  }

  // 获取文件夹下的所有书签
  static async getBookmarksByFolder(folderId: string): Promise<BookmarkItem[]> {
    const allBookmarks = await this.getAllBookmarks();
    const bookmarks: BookmarkItem[] = [];
    
    const findAndExtractBookmarks = (nodes: ChromeBookmark[]) => {
      nodes.forEach(node => {
        if (node.id === folderId && node.children) {
          this.extractBookmarks(node.children, bookmarks);
        } else if (node.children) {
          findAndExtractBookmarks(node.children);
        }
      });
    };
    
    findAndExtractBookmarks(allBookmarks);
    return bookmarks;
  }

  // 递归提取书签
  private static extractBookmarks(nodes: ChromeBookmark[], bookmarks: BookmarkItem[]) {
    nodes.forEach(node => {
      if (node.url) {
        bookmarks.push({
          id: node.id,
          title: node.title,
          url: node.url,
          parentId: node.parentId || '',
          favicon: this.getFaviconUrl(node.url)
        });
      } else if (node.children) {
        this.extractBookmarks(node.children, bookmarks);
      }
    });
  }

  // 获取favicon URL
  private static getFaviconUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
    } catch {
      return '';
    }
  }

  // 搜索书签
  static async searchBookmarks(query: string): Promise<BookmarkItem[]> {
    if (!query.trim()) return [];
    
    const allBookmarks = await this.getAllBookmarks();
    const results: BookmarkItem[] = [];
    const lowerQuery = query.toLowerCase();
    
    const searchInNodes = (nodes: ChromeBookmark[]) => {
      nodes.forEach(node => {
        if (node.url) {
          const titleMatch = node.title.toLowerCase().includes(lowerQuery);
          const urlMatch = node.url.toLowerCase().includes(lowerQuery);
          
          if (titleMatch || urlMatch) {
            results.push({
              id: node.id,
              title: node.title,
              url: node.url,
              parentId: node.parentId || '',
              favicon: this.getFaviconUrl(node.url)
            });
          }
        }
        if (node.children) {
          searchInNodes(node.children);
        }
      });
    };
    
    searchInNodes(allBookmarks);
    return results;
  }

  // 获取所有书签项（仅URL）
  static async getAllBookmarkItems(): Promise<BookmarkItem[]> {
    const allBookmarks = await this.getAllBookmarks();
    const bookmarkItems: BookmarkItem[] = [];
    
    const extractAllBookmarks = (nodes: ChromeBookmark[]) => {
      nodes.forEach(node => {
        if (node.url) {
          bookmarkItems.push({
            id: node.id,
            title: node.title,
            url: node.url,
            parentId: node.parentId || '',
            favicon: this.getFaviconUrl(node.url)
          });
        }
        if (node.children) {
          extractAllBookmarks(node.children);
        }
      });
    };
    
    extractAllBookmarks(allBookmarks);
    return bookmarkItems;
  }

  // 开发环境的模拟数据
  private static getMockBookmarks(): ChromeBookmark[] {
    return [{
      id: '0',
      title: '',
      children: [
        {
          id: '1',
          parentId: '0',
          title: 'Bookmarks Bar',
          children: [
            {
              id: '10',
              parentId: '1',
              title: 'Development',
              children: [
                { id: '100', parentId: '10', title: 'GitHub', url: 'https://github.com' },
                { id: '101', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '102', parentId: '10', title: 'Stack OverflowStack Overflow', url: 'https://stackoverflow.com' },
                { id: '103', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '104', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '105', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '106', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '107', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '108', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '109', parentId: '10', title: 'Stack OverflowStack OverflowStack Overflow', url: 'https://stackoverflow.com' },
                { id: '110', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '111', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '112', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '113', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '114', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '115', parentId: '10', title: 'Stack OverflowStack Overflow', url: 'https://stackoverflow.com' },
                { id: '116', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '117', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '118', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '119', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '120', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '121', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '122', parentId: '10', title: 'Stack OverflowStack OverflowStack Overflow', url: 'https://stackoverflow.com' },
                { id: '123', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '124', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '125', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '126', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '127', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '128', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '129', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '130', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '131', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '132', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '133', parentId: '10', title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
                { id: '134', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '135', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '136', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '137', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '138', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '139', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '140', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '141', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '142', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '143', parentId: '10', title: 'Stack Overflow', url: 'https://stackoverflow.com' },
                { id: '144', parentId: '10', title: 'MDN Web Docs', url: 'https://developer.mozilla.org' }
              ]
            },
            {
              id: '11',
              parentId: '1',
              title: 'Design',
              children: [
                { id: '1110', parentId: '11', title: 'Dribbble', url: 'https://dribbble.com' },
                { id: '1111', parentId: '11', title: 'Behance', url: 'https://behance.net' },
                { id: '1112', parentId: '11', title: 'Figma', url: 'https://figma.com' }
              ]
            },
            {
              id: '12',
              parentId: '1',
              title: 'Tools',
              children: [
                { id: '1120', parentId: '12', title: 'Google', url: 'https://google.com' },
                { id: '1121', parentId: '12', title: 'Gmail', url: 'https://gmail.com' },
                { id: '1122', parentId: '12', title: 'Google Drive', url: 'https://drive.google.com' }
              ]
            },{
              id: '13',
              parentId: '1',
              title: 'Tools1',
              children: [{ id: '11201', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '14',
              parentId: '1',
              title: 'Tools2',
              children: [{ id: '11202', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '15',
              parentId: '1',
              title: 'Tools3',
              children: [{ id: '11203', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '16',
              parentId: '1',
              title: 'Tools4',
              children: [{ id: '11204', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '17',
              parentId: '1',
              title: 'Tools5',
              children: [{ id: '11205', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '18',
              parentId: '1',
              title: 'Tools6',
              children: [{ id: '11206', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '19',
              parentId: '1',
              title: 'Tools7',
              children: [{ id: '11207', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '20',
              parentId: '1',
              title: 'Tools8',
              children: [{ id: '11208', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '21',
              parentId: '1',
              title: 'Tools9',
              children: [{ id: '11209', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '22',
              parentId: '1',
              title: 'Tools10',
              children: [{ id: '112010', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '23',
              parentId: '1',
              title: 'Tools11',
              children: [{ id: '112011', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '24',
              parentId: '1',
              title: 'Tools12',
              children: [{ id: '112012', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '25',
              parentId: '1',
              title: 'Tools13',
              children: [{ id: '112013', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '26',
              parentId: '1',
              title: 'Tools14',
              children: [{ id: '112014', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '27',
              parentId: '1',
              title: 'Tools15',
              children: [{ id: '112015', parentId: '12', title: 'Google', url: 'https://google.com' },]
            },{
              id: '28',
              parentId: '1',
              title: 'Tools16',
              children: [{ id: '112016', parentId: '12', title: 'Google', url: 'https://google.com' },]
            }
          ]
        }
      ]
    }];
  }
}
