<script>
  import { onDestroy } from "svelte";
  import { page } from "$app/stores";
  import Carousel from "$lib/component/carousel.svelte";
  import SidebarCategories from "$lib/component/SidebarCategories.svelte";
  import MasonryGallery from "$lib/component/MasonryGallery.svelte";
  import MasonryVideo from "$lib/component/MasonryVideo.svelte";
  import { searchStore } from "$lib/stores/searchStore";

  export let data;
  $: ({ goods } = data);

  const PIXABAY_KEY = import.meta.env.VITE_PIXABAY_API_KEY;

  let displayGoods = [];
  let searchLoading = false;
  let searchDone = false;
  let resultCount = 0;
  let currentType = "all";

  // Pagination state
  let currentPage = 1;
  let isLoadingMore = false;
  let hasMore = true;
  let activeParams = {
    type: "all",
    orientation: "all",
    color: "all",
    resolution: "all",
    keyword: "",
  };

  let initializedGoods = null;
  $: if (!searchDone && goods !== initializedGoods) {
    displayGoods = goods;
    initializedGoods = goods;
    currentPage = 1;
    hasMore = true;
  }

  $: isVideoSearch = currentType === "video";

  const typeMap = {
    all: "",
    photo: "photo",
    illustration: "illustration",
    vector: "vector",
    video: "video",
  };
  const orientMap = {
    all: "",
    horizontal: "horizontal",
    vertical: "vertical",
    square: "squarish",
  };
  const colorMap = {
    all: "",
    red: "red",
    orange: "orange",
    yellow: "yellow",
    green: "green",
    turquoise: "turquoise",
    blue: "blue",
    purple: "lilac",
    pink: "pink",
    white: "white",
    gray: "gray",
    black: "black",
    brown: "brown",
    grayscale: "grayscale",
    transparent: "transparent",
  };
  const minWidthMap = { all: 0, sd: 0, hd: 1080, fhd: 1920, "4k": 3840 };

  async function doSearch({
    type = "all",
    orientation = "all",
    color = "all",
    resolution = "all",
    keyword = "",
  } = {}) {
    currentType = type;
    searchLoading = true;
    searchDone = true;
    currentPage = 1;
    hasMore = true;
    activeParams = { type, orientation, color, resolution, keyword };

    const isVideo = type === "video";

    // Pixabay has separate endpoints for videos
    const baseUrl = isVideo
      ? "https://pixabay.com/api/videos/"
      : "https://pixabay.com/api/";

    const params = new URLSearchParams({
      key: PIXABAY_KEY,
      safesearch: "true",
      per_page: "20",
      page: "1",
    });
    if (keyword) params.set("q", keyword);
    if (!isVideo) {
      if (typeMap[type]) params.set("image_type", typeMap[type]);
      if (orientMap[orientation])
        params.set("orientation", orientMap[orientation]);
      if (colorMap[color]) params.set("colors", colorMap[color]);
      const minW = minWidthMap[resolution] || 0;
      if (minW > 0) params.set("min_width", String(minW));
    }

    try {
      const res = await fetch(`${baseUrl}?${params}`);
      const json = await res.json();
      displayGoods = json.hits || [];
      resultCount = json.totalHits || 0;

      // If we got fewer items than per_page, or reached totalHits, no more items
      if (
        displayGoods.length >= resultCount ||
        (json.hits && json.hits.length < 20)
      ) {
        hasMore = false;
      }
    } catch (err) {
      console.error("Pixabay search error", err);
      displayGoods = [];
    } finally {
      searchLoading = false;
    }
  }

  async function loadMore() {
    if (isLoadingMore || !hasMore || searchLoading) return;

    isLoadingMore = true;
    const nextPage = currentPage + 1;

    const isVideo = currentType === "video";
    const baseUrl = isVideo
      ? "https://pixabay.com/api/videos/"
      : "https://pixabay.com/api/";

    // Determine correct page to fetch.
    // If recommended mode (not searched) and displayGoods has fewer than 20 items (e.g. initial 8 items),
    // fetch page 1 first to load the full 20 popular items, then filter out the 8 duplicates.
    let pageToFetch = nextPage;
    if (!searchDone && currentPage === 1 && displayGoods.length <= 8) {
      pageToFetch = 1;
    }

    const params = new URLSearchParams({
      key: PIXABAY_KEY,
      safesearch: "true",
      per_page: "20",
      page: String(pageToFetch),
    });

    if (searchDone) {
      const { type, orientation, color, resolution, keyword } = activeParams;
      if (keyword) params.set("q", keyword);
      if (!isVideo) {
        if (typeMap[type]) params.set("image_type", typeMap[type]);
        if (orientMap[orientation])
          params.set("orientation", orientMap[orientation]);
        if (colorMap[color]) params.set("colors", colorMap[color]);
        const minW = minWidthMap[resolution] || 0;
        if (minW > 0) params.set("min_width", String(minW));
      }
    } else {
      params.set("order", "popular");
    }

    try {
      const res = await fetch(`${baseUrl}?${params}`);
      const json = await res.json();
      const newHits = json.hits || [];

      if (newHits.length === 0) {
        hasMore = false;
      } else {
        // Filter out duplicate IDs
        const existingIds = new Set(displayGoods.map((item) => item.id));
        const uniqueHits = newHits.filter((item) => !existingIds.has(item.id));

        displayGoods = [...displayGoods, ...uniqueHits];

        // Progress currentPage when we fetch nextPage
        if (pageToFetch > currentPage) {
          currentPage = pageToFetch;
        }

        const totalHits = json.totalHits || 0;
        if (displayGoods.length >= totalHits || newHits.length < 20) {
          hasMore = false;
        }
      }
    } catch (err) {
      console.error("Error loading more items:", err);
    } finally {
      isLoadingMore = false;
    }
  }

  function infiniteScroll(node) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          !isLoadingMore &&
          hasMore &&
          !searchLoading
        ) {
          loadMore();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(node);

    return {
      destroy() {
        observer.disconnect();
      },
    };
  }

  function handleSearch(e) {
    doSearch(e.detail);
  }

  // Subscribe to Navbar search store
  const unsubSearch = searchStore.subscribe(({ keyword, triggered }) => {
    if (triggered && keyword) {
      // Reset store flag to avoid re-triggering on re-render
      searchStore.update((s) => ({ ...s, triggered: false }));
      doSearch({ keyword });
    }
  });

  // Handle URL search parameter on navigation
  $: {
    const q = $page.url.searchParams.get("q");
    if (q) doSearch({ keyword: q });
  }

  onDestroy(unsubSearch);
</script>

<div class="min-h-screen bg-[#f8f8f7]">
  <div
    class="max-w-[1600px] mx-auto px-8 pt-7 pb-14 flex flex-col lg:flex-row lg:items-start gap-0"
  >
    <aside
      class="w-full lg:w-[200px] xl:w-[240px] 2xl:w-[280px] shrink-0 lg:pr-6 lg:sticky lg:top-6 lg:self-start mb-8 lg:mb-0 z-30"
    >
      <SidebarCategories on:search={handleSearch} loading={searchLoading} />
    </aside>

    <div class="flex-1 min-w-0 w-full lg:w-auto">
      <section class="mb-6">
        <Carousel />
      </section>

      <div class="flex items-center gap-3 mb-[18px]">
        <div class="flex-1 h-px bg-[#e4e4e4]"></div>
        <span
          class="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#aaa] whitespace-nowrap"
        >
          {#if searchDone}
            พบ {resultCount.toLocaleString()} รายการ
          {:else}
            สินค้าแนะนำ
          {/if}
        </span>
        <div class="flex-1 h-px bg-[#e4e4e4]"></div>
      </div>

      {#if searchLoading}
        <div
          class="flex flex-col items-center justify-center gap-[14px] py-20 text-[#aaa] text-[13px] tracking-[0.04em]"
        >
          <span class="loading-spinner"></span>
          <p>กำลังค้นหา...</p>
        </div>
      {:else}
        {#if isVideoSearch}
          <MasonryVideo goods={displayGoods} />
        {:else}
          <MasonryGallery goods={displayGoods} />
        {/if}

        <!-- Infinite Scroll Trigger -->
        {#if displayGoods.length > 0}
          <div
            use:infiniteScroll
            class="py-12 flex flex-col items-center justify-center gap-3 text-gray-500 w-full"
          >
            {#if isLoadingMore}
              <span class="loading-spinner"></span>
              <span
                class="text-[12px] font-medium tracking-wider uppercase text-gray-400"
                >กำลังโหลดเพิ่มเติม...</span
              >
            {:else if !hasMore}
              <div class="flex items-center gap-3 w-full mt-4">
                <div class="flex-1 h-px bg-[#e4e4e4]"></div>
                <span
                  class="text-[11px] font-semibold tracking-[0.12em] uppercase text-[#ccc] whitespace-nowrap"
                >
                  ไม่มีข้อมูลเพิ่มเติมแล้ว
                </span>
                <div class="flex-1 h-px bg-[#e4e4e4]"></div>
              </div>
            {/if}
          </div>
        {/if}
      {/if}
    </div>
  </div>
</div>

<style>
  .loading-spinner {
    width: 28px;
    height: 28px;
    border: 2.5px solid #e0e0e0;
    border-top-color: #111;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
    display: inline-block;
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
