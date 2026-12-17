import type { ChromeBookmark } from '@/types/chrome-bookmarks';

const DAY = 1000 * 60 * 60 * 24;

// 开发环境的模拟数据
export function getMockBookmarks(): ChromeBookmark[] {
  const now = Date.now();

  const link = (
    id: string,
    parentId: string,
    title: string,
    url: string,
    daysAgo: number,
    index: number
  ): ChromeBookmark => ({
    id,
    parentId,
    title,
    url,
    dateAdded: now - DAY * daysAgo,
    index,
  });

  const extraTools: ChromeBookmark[] = Array.from({ length: 14 }, (_, i) => {
    const n = i + 3;
    const folderId = String(13 + n);
    const linkId = String((13 + n) * 10);
    return {
      id: folderId,
      parentId: '1',
      title: `Tools${n}`,
      children: [link(linkId, folderId, 'Google', 'https://google.com', 30, 0)],
    };
  });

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
              // 直接在 Work 下的书签
              link('100', '10', 'Company Website', 'https://company.com', 7, 0),
              link('101', '10', 'HR System', 'https://hr.company.com', 3, 1),
              // 子文件夹 Project1
              {
                id: '102',
                parentId: '10',
                title: 'Project1',
                children: [
                  link('1020', '102', 'Project1 Docs', 'https://docs.project1.com', 10, 0),
                  link('1021', '102', 'Project1 API', 'https://api.project1.com', 5, 1),
                  link('1022', '102', 'Project1 Dashboard', 'https://dashboard.project1.com', 2, 2),
                  link('1023', '102', 'Project1 GitHub', 'https://github.com/company/project1', 1, 3),
                ],
              },
              // 子文件夹 Project2
              {
                id: '103',
                parentId: '10',
                title: 'Project2',
                children: [
                  link('1030', '103', 'Project2 Staging', 'https://staging.project2.com', 8, 0),
                  link('1031', '103', 'Project2 Production', 'https://project2.com', 6, 1),
                  link('1032', '103', 'Project2 CI/CD', 'https://ci.project2.com', 4, 2),
                ],
              },
              // 子文件夹 Resources
              {
                id: '104',
                parentId: '10',
                title: 'Resources',
                children: [
                  link('1040', '104', 'Stack Overflow', 'https://stackoverflow.com', 15, 0),
                  link('1041', '104', 'MDN Web Docs', 'https://developer.mozilla.org', 12, 1),
                  link('1042', '104', 'Can I Use', 'https://caniuse.com', 9, 2),
                ],
              },
            ],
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
                  link('1100', '110', 'Coursera', 'https://coursera.org', 25, 0),
                  link('1101', '110', 'Udemy', 'https://udemy.com', 22, 1),
                  link('1102', '110', 'YouTube', 'https://youtube.com', 19, 2),
                ],
              },
              // 子文件夹 Social
              {
                id: '111',
                parentId: '11',
                title: 'Social',
                children: [
                  link('1110', '111', 'Twitter', 'https://twitter.com', 30, 0),
                  link('1111', '111', 'LinkedIn', 'https://linkedin.com', 28, 1),
                  link('1112', '111', 'GitHub', 'https://github.com', 26, 2),
                ],
              },
            ],
          },
          {
            id: '12',
            parentId: '1',
            title: 'Design',
            children: [
              link('120', '12', 'Dribbble', 'https://dribbble.com', 20, 0),
              link('121', '12', 'Behance', 'https://behance.net', 18, 1),
              link('122', '12', 'Figma', 'https://figma.com', 16, 2),
            ],
          },
          {
            id: '13',
            parentId: '1',
            title: 'Tools',
            children: [
              link('130', '13', 'Google', 'https://google.com', 35, 0),
              link('131', '13', 'Gmail', 'https://gmail.com', 33, 1),
              link('132', '13', 'Google Drive', 'https://drive.google.com', 31, 2),
            ],
          },
          ...extraTools,
        ],
      },
    ],
  }];
}
