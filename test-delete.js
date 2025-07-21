// 测试删除功能
async function testDelete() {
  const r2ApiUrl = 'https://r2.galgame.life'; // 替换为实际的 API URL
  
  // 首先获取音乐列表
  console.log('获取音乐列表...');
  const listResponse = await fetch(`${r2ApiUrl}/?type=music`);
  const listData = await listResponse.json();
  console.log('音乐列表:', listData);
  
  if (listData.files && listData.files.length > 0) {
    const firstFile = listData.files[0];
    console.log('\n第一个文件的信息:');
    console.log('Key:', firstFile.key);
    console.log('Custom Metadata:', firstFile.customMetadata);
    
    if (firstFile.customMetadata) {
      console.log('Cover URL:', firstFile.customMetadata.coverUrl);
      console.log('Lyrics URL:', firstFile.customMetadata.lyricsUrl);
    }
  }
  
  // 测试删除 API
  // const deleteKey = 'your-test-file-key';
  // console.log(`\n测试删除文件: ${deleteKey}`);
  // const deleteResponse = await fetch(`${r2ApiUrl}/${deleteKey}`, {
  //   method: 'DELETE'
  // });
  // const deleteResult = await deleteResponse.json();
  // console.log('删除结果:', deleteResult);
}

testDelete().catch(console.error);
