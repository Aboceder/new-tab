import type { ChromeBookmark, BookmarkFolder, BookmarkItem } from '@/types/chrome-bookmarks';

// Chrome 书签树根级容器，不计入文件夹路径
const ROOT_TITLES = new Set([
  'Bookmarks Bar', '书签栏',
  'Other Bookmarks', '其他书签',
  'Mobile Bookmarks', '移动设备书签',
]);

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

  // 获取所有文件夹（只返回一级文件夹）
  static async getAllFolders(bookmarks?: ChromeBookmark[]): Promise<BookmarkFolder[]> {
    const allBookmarks = bookmarks || await this.getAllBookmarks();
    const folders: BookmarkFolder[] = [];
    
    // 只提取书签栏下的一级文件夹
    const bookmarksBar = allBookmarks[0]?.children?.find(
      node => node.title === 'Bookmarks Bar' || node.title === '书签栏'
    );
    
    if (bookmarksBar && bookmarksBar.children) {
      bookmarksBar.children.forEach(node => {
        // 只添加文件夹（有children但没有url的节点）
        if (!node.url && node.children) {
          folders.push({
            id: node.id,
            title: node.title || 'Untitled Folder',
            count: this.countBookmarks(node.children)
          });
        }
      });
    }
    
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

  // 获取文件夹的层级结构（包含子文件夹和书签）
  static async getFolderStructure(folderId: string): Promise<{ folders: BookmarkFolder[], bookmarks: BookmarkItem[], folderPath: string[] }> {
    const allBookmarks = await this.getAllBookmarks();
    const result: { folders: BookmarkFolder[], bookmarks: BookmarkItem[], folderPath: string[] } = {
      folders: [],
      bookmarks: [],
      folderPath: []
    };
    
    // 构建文件夹路径
    const buildPath = (targetId: string, nodes: ChromeBookmark[], path: string[] = []): string[] => {
      for (const node of nodes) {
        if (node.id === targetId) {
          return [...path, node.title || 'Untitled'];
        }
        if (node.children) {
          const foundPath = buildPath(targetId, node.children, [...path, node.title || '']);
          if (foundPath.length > path.length) {
            return foundPath;
          }
        }
      }
      return path;
    };
    
    // 查找目标文件夹并提取内容
    const findFolder = (nodes: ChromeBookmark[]) => {
      nodes.forEach(node => {
        if (node.id === folderId && node.children) {
          // 提取子文件夹
          node.children.forEach(child => {
            if (!child.url && child.children) {
              result.folders.push({
                id: child.id,
                title: child.title || 'Untitled Folder',
                count: this.countBookmarks(child.children)
              });
            } else if (child.url) {
              // 直接在当前文件夹下的书签
              result.bookmarks.push({
                id: child.id,
                title: child.title,
                url: child.url,
                parentId: child.parentId || '',
                favicon: this.getFaviconUrl(child.url),
                dateAdded: child.dateAdded,
                index: child.index
              });
            }
          });
        } else if (node.children) {
          findFolder(node.children);
        }
      });
    };
    
    result.folderPath = buildPath(folderId, allBookmarks).filter(p => p !== '' && p !== 'Bookmarks Bar' && p !== '书签栏');
    findFolder(allBookmarks);
    
    return result;
  }

  // 获取文件夹下所有层级的书签（按子文件夹分组）
  static async getBookmarksByFolderGrouped(folderId: string): Promise<Array<{ folder: BookmarkFolder & { path: string[] }, bookmarks: BookmarkItem[] }>> {
    const allBookmarks = await this.getAllBookmarks();
    const groups: Array<{ folder: BookmarkFolder & { path: string[] }, bookmarks: BookmarkItem[] }> = [];
    
    // 直接查找目标文件夹获取其名称
    let currentFolderName = '';
    const findFolderName = (nodes: ChromeBookmark[]): void => {
      for (const node of nodes) {
        if (node.id === folderId) {
          currentFolderName = node.title || 'Untitled';
          return;
        }
        if (node.children) {
          findFolderName(node.children);
        }
      }
    };
    findFolderName(allBookmarks);
    
    const structure = await this.getFolderStructure(folderId);
    
    // 添加子文件夹的书签
    for (const subFolder of structure.folders) {
      const subBookmarks = await this.getBookmarksByFolder(subFolder.id);
      if (subBookmarks.length > 0) {
        groups.push({
          folder: {
            ...subFolder,
            path: [currentFolderName, subFolder.title]
          },
          bookmarks: subBookmarks
        });
      }
    }
    
    // 添加直接在当前文件夹下的书签
    if (structure.bookmarks.length > 0) {
      // 如果有子文件夹，需要显示当前文件夹的路径
      const path = structure.folders.length > 0 ? [currentFolderName] : [];
      groups.push({
        folder: {
          id: folderId,
          title: currentFolderName,
          count: structure.bookmarks.length,
          path: path
        },
        bookmarks: structure.bookmarks
      });
    }
    
    return groups;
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
          favicon: this.getFaviconUrl(node.url),
          dateAdded: node.dateAdded,
          index: node.index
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
    
    // 建立 id -> 所在文件夹路径 的索引，供搜索结果显示
    const pathMap = new Map<string, string[]>();
    const buildPathIndex = (nodes: ChromeBookmark[], path: string[]) => {
      nodes.forEach(node => {
        if (node.url) {
          pathMap.set(node.id, path);
        } else if (node.children) {
          const isRoot = !node.title || ROOT_TITLES.has(node.title);
          buildPathIndex(node.children, isRoot ? path : [...path, node.title]);
        }
      });
    };
    buildPathIndex(allBookmarks, []);
    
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
              favicon: this.getFaviconUrl(node.url),
              dateAdded: node.dateAdded,
              index: node.index,
              path: pathMap.get(node.id) || []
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
            favicon: this.getFaviconUrl(node.url),
            dateAdded: node.dateAdded,
            index: node.index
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
              title: 'Work',
              children: [
                // 直接在Work下的书签
                { id: '100', parentId: '10', title: 'Company Website', url: 'https://company.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 7, index: 0 },
                { id: '101', parentId: '10', title: 'HR System', url: 'https://hr.company.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 3, index: 1 },
                // 子文件夹 Project1
                {
                  id: '102',
                  parentId: '10',
                  title: 'Project1',
                  children: [
                    { id: '1020', parentId: '102', title: 'Project1 Docs', url: 'https://docs.project1.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 10, index: 0 },
                    { id: '1021', parentId: '102', title: 'Project1 API', url: 'https://api.project1.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 5, index: 1 },
                    { id: '1022', parentId: '102', title: 'Project1 Dashboard', url: 'https://dashboard.project1.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 2, index: 2 },
                    { id: '1023', parentId: '102', title: 'Project1 GitHub', url: 'https://github.com/company/project1', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 1, index: 3 }
                  ]
                },
                // 子文件夹 Project2
                {
                  id: '103',
                  parentId: '10',
                  title: 'Project2',
                  children: [
                    { id: '1030', parentId: '103', title: 'Project2 Staging', url: 'https://staging.project2.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 8, index: 0 },
                    { id: '1031', parentId: '103', title: 'Project2 Production', url: 'https://project2.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 6, index: 1 },
                    { id: '1032', parentId: '103', title: 'Project2 CI/CD', url: 'https://ci.project2.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 4, index: 2 }
                  ]
                },
                // 子文件夹 Resources
                {
                  id: '104',
                  parentId: '10',
                  title: 'Resources',
                  children: [
                    { id: '1040', parentId: '104', title: 'Stack Overflow', url: 'https://stackoverflow.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 15, index: 0 },
                    { id: '1041', parentId: '104', title: 'MDN Web Docs', url: 'https://developer.mozilla.org', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 12, index: 1 },
                    { id: '1042', parentId: '104', title: 'Can I Use', url: 'https://caniuse.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 9, index: 2 }
                  ]
                }
              ]
            },
            {
              id: '11',
              parentId: '1',
              title: 'Personal',
              children: [
                // 子文件夹 Learning
                {
                  id: '110',
                  parentId: '11',
                  title: 'Learning',
                  children: [
                    { id: '1100', parentId: '110', title: 'Coursera', url: 'https://coursera.org', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 25, index: 0 },
                    { id: '1101', parentId: '110', title: 'Udemy', url: 'https://udemy.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 22, index: 1 },
                    { id: '1102', parentId: '110', title: 'YouTube', url: 'https://youtube.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 19, index: 2 }
                  ]
                },
                // 子文件夹 Social
                {
                  id: '111',
                  parentId: '11',
                  title: 'Social',
                  children: [
                    { id: '1110', parentId: '111', title: 'Twitter', url: 'https://twitter.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 30, index: 0 },
                    { id: '1111', parentId: '111', title: 'LinkedIn', url: 'https://linkedin.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 28, index: 1 },
                    { id: '1112', parentId: '111', title: 'GitHub', url: 'https://github.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 26, index: 2 }
                  ]
                }
              ]
            },
            {
              id: '12',
              parentId: '1',
              title: 'Design',
              children: [
                { id: '120', parentId: '12', title: 'Dribbble', url: 'https://dribbble.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 20, index: 0 },
                { id: '121', parentId: '12', title: 'Behance', url: 'https://behance.net', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 18, index: 1 },
                { id: '122', parentId: '12', title: 'Figma', url: 'https://figma.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 16, index: 2 }
              ]
            },
            {
              id: '13',
              parentId: '1',
              title: 'Tools',
              children: [
                { id: '130', parentId: '13', title: 'Google', url: 'https://google.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 35, index: 0 },
                { id: '131', parentId: '13', title: 'Gmail', url: 'https://gmail.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 33, index: 1 },
                { id: '132', parentId: '13', title: 'Google Drive', url: 'https://drive.google.com', dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 31, index: 2 }
              ]
            },
            {
              id: '14',
              parentId: '1',
              title: 'Tools3',
              children: [{ id: '160', parentId: '16', title: 'Google', url: 'https://google.com' },]
            },{
              id: '17',
              parentId: '1',
              title: 'Tools4',
              children: [{ id: '170', parentId: '17', title: 'Google', url: 'https://google.com' },]
            },{
              id: '18',
              parentId: '1',
              title: 'Tools5',
              children: [{ id: '180', parentId: '18', title: 'Google', url: 'https://google.com' },]
            },{
              id: '19',
              parentId: '1',
              title: 'Tools6',
              children: [{ id: '190', parentId: '19', title: 'Google', url: 'https://google.com' },]
            },{
              id: '20',
              parentId: '1',
              title: 'Tools7',
              children: [{ id: '200', parentId: '20', title: 'Google', url: 'https://google.com' },]
            },{
              id: '21',
              parentId: '1',
              title: 'Tools8',
              children: [{ id: '210', parentId: '21', title: 'Google', url: 'https://google.com' },]
            },{
              id: '22',
              parentId: '1',
              title: 'Tools9',
              children: [{ id: '220', parentId: '22', title: 'Google', url: 'https://google.com' },]
            },{
              id: '23',
              parentId: '1',
              title: 'Tools10',
              children: [{ id: '230', parentId: '23', title: 'Google', url: 'https://google.com' },]
            },{
              id: '24',
              parentId: '1',
              title: 'Tools11',
              children: [{ id: '240', parentId: '24', title: 'Google', url: 'https://google.com' },]
            },{
              id: '25',
              parentId: '1',
              title: 'Tools12',
              children: [{ id: '250', parentId: '25', title: 'Google', url: 'https://google.com' },]
            },{
              id: '26',
              parentId: '1',
              title: 'Tools13',
              children: [{ id: '260', parentId: '26', title: 'Google', url: 'https://google.com' },]
            },{
              id: '27',
              parentId: '1',
              title: 'Tools14',
              children: [{ id: '270', parentId: '27', title: 'Google', url: 'https://google.com' },]
            },{
              id: '28',
              parentId: '1',
              title: 'Tools15',
              children: [{ id: '280', parentId: '28', title: 'Google', url: 'https://google.com' },]
            },{
              id: '29',
              parentId: '1',
              title: 'Tools16',
              children: [{ id: '290', parentId: '29', title: 'Google', url: 'https://google.com' },]
            }
          ]
        }
      ]
    }];
  }
}
