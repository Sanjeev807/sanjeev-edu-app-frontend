const unsupported = () => {
  throw new Error('Bookmarks are not exposed by the current backend API');
};

export async function createBookmark() {
  unsupported();
}

export async function getLectureBookmarks() {
  return [];
}

export async function updateBookmark() {
  unsupported();
}

export async function deleteBookmark() {
  unsupported();
}

export async function getUserBookmarks() {
  return [];
}
