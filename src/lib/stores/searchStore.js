import { writable } from 'svelte/store';

/**
 * Shared search state between Navbar and Home page.
 * When the navbar dispatches a search, it updates this store.
 * The home page subscribes and triggers a Pixabay fetch.
 */
export const searchStore = writable({
  keyword: '',
  triggered: false,   // flips to true to signal a new search
});

/** Call this from anywhere to trigger a search on the home page */
export function triggerSearch(keyword) {
  searchStore.set({ keyword: keyword.trim(), triggered: true });
}
