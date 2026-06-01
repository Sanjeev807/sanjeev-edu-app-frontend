const getYouTubeVideoId = (url) => {
  const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
  const match = url.match(regExp);
  console.log(`Testing: ${url}`);
  console.log(`  Match[7]: "${match ? match[7] : 'NO MATCH'}"`);
  console.log(`  Length: ${match && match[7] ? match[7].length : 'N/A'}`);
  return (match && match[7] && match[7].length === 11) ? match[7] : null;
};

const testUrls = [
  'https://www.youtube.com/embed/w7ejDZ8SWv8',
  'https://www.youtube.com/embed/Rh3tobg7hEo',
  'https://www.youtube.com/watch?v=TlB_eWDSMt4',
];

testUrls.forEach(url => {
  const id = getYouTubeVideoId(url);
  console.log(`  Result: ${id}\n`);
});
