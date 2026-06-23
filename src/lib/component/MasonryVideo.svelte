<script>
  import { goto } from "$app/navigation";
  import { onMount, tick } from "svelte";
  import { formatNumber } from "$lib/formatNumber";
  import { cartStore } from "$lib/stores/cartStore";
  export let goods = [];

  let galleryContainer;
  let resizeTimeout;
  let layoutTimeout;

  function scheduleLayoutRecalculation() {
    clearTimeout(layoutTimeout);
    layoutTimeout = setTimeout(async () => {
      await tick();
      initMasonryLayout();
    }, 60);
  }

  function getColumnCount() {
    if (typeof window === "undefined") return 3;
    const width = window.innerWidth;
    if (width >= 1280) return 4;
    if (width >= 1024) return 3;
    if (width >= 768) return 3;
    if (width >= 640) return 2;
    return 1;
  }

  function initMasonryLayout() {
    if (!galleryContainer) return;

    const items = Array.from(
      galleryContainer.querySelectorAll(".masonry-item"),
    );

    if (typeof window !== "undefined" && window.innerWidth <= 640) {
      galleryContainer.style.height = "auto";
      items.forEach((item) => {
        item.style.position = "relative";
        item.style.left = "auto";
        item.style.top = "auto";
        item.style.width = "100%";
        item.classList.add("layout-ready");
      });
      return;
    }

    if (items.length === 0) {
      galleryContainer.style.height = "0px";
      return;
    }

    const gap = 6;
    const columns = getColumnCount();
    const columnHeights = new Array(columns).fill(0);

    items.forEach((item) => {
      const itemHeight = item.offsetHeight;
      if (itemHeight === 0) return;

      const shortestColumnIndex = columnHeights.indexOf(
        Math.min(...columnHeights),
      );

      item.style.position = "absolute";
      item.style.left = `calc(${shortestColumnIndex * (100 / columns)}% + ${shortestColumnIndex > 0 ? (gap * shortestColumnIndex) / columns : 0}px)`;
      item.style.top = `${columnHeights[shortestColumnIndex]}px`;
      item.style.width = `calc(${100 / columns}% - ${(gap * (columns - 1)) / columns}px)`;

      columnHeights[shortestColumnIndex] += itemHeight + gap;
      item.classList.add("layout-ready");
    });

    const maxHeight = Math.max(...columnHeights);
    galleryContainer.style.height = `${maxHeight}px`;
  }

  function handleImageLoad() {
    scheduleLayoutRecalculation();
  }

  function handleResize() {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
      scheduleLayoutRecalculation();
    }, 80);
  }

  onMount(() => {
    scheduleLayoutRecalculation();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", handleResize);
    }
    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", handleResize);
      }
      clearTimeout(resizeTimeout);
      clearTimeout(layoutTimeout);
    };
  });

  $: if (goods && galleryContainer) {
    scheduleLayoutRecalculation();
  }

  function ViewDetail(id) {
    goto(`/product?id=${id}&type=video`);
  }
</script>

<div bind:this={galleryContainer} class="masonry-container relative">
  {#each goods as good (good.id)}
    <div class="masonry-item">
      <div
        class="card-wrapper group"
        on:click={() => ViewDetail(good.id)}
        role="button"
        tabindex="0"
        on:keydown={(e) => e.key === "Enter" && ViewDetail(good.id)}
      >
        <div
          class="relative overflow-hidden bg-gray-50"
          style="aspect-ratio: {good.imageWidth} / {good.imageHeight};"
        >
          <img
            src={good.videos.tiny.thumbnail}
            alt={good.tags}
            class="card-image w-full h-full object-cover"
            on:load={handleImageLoad}
            loading="lazy"
          />

          <!-- Hover Overlay -->
          <div class="card-overlay">
            <!-- Top: type + resolution -->
            <div class="overlay-top">
              <span class="tag-pill">{good.type}</span>
              <span class="resolution-text"
                >{good.imageWidth} × {good.imageHeight}</span
              >
            </div>

            <!-- Center: action buttons -->
            <div class="overlay-center">
              <button
                on:click|stopPropagation={() => cartStore.addItem(good)}
                class="action-btn"
                aria-label="Add to cart"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                  <path d="M4 19a2 2 0 1 0 4 0a2 2 0 0 0 -4 0" />
                  <path d="M12.5 17h-6.5v-14h-2" />
                  <path d="M6 5l14 1l-.86 6.017m-2.64 .983h-10.5" />
                  <path d="M16 19h6" />
                  <path d="M19 16v6" />
                </svg>
              </button>
              <button
                on:click|stopPropagation={() => ViewDetail(good.id)}
                class="action-btn"
                aria-label="View detail"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path stroke="none" d="M0 0h24v24H0z" fill="none" />
                  <path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0" />
                  <path d="M21 21l-6 -6" />
                </svg>
              </button>
            </div>

            <!-- Bottom: stats -->
            <div class="overlay-bottom">
              <span class="stat-item" title="Downloads">
                <svg
                  class="stat-icon"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                  />
                </svg>
                {formatNumber(good.downloads)}
              </span>
              <span class="stat-item" title="Likes">
                <svg
                  class="stat-icon"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                {formatNumber(good.likes)}
              </span>
              <span class="stat-item" title="Views">
                <svg
                  class="stat-icon"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                  />
                </svg>
                {formatNumber(good.views)}
              </span>
              <span class="free-badge">ฟรี</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  {/each}
</div>

<style>
  .masonry-container {
    position: relative;
  }

  .masonry-item {
    position: absolute;
    opacity: 0;
    pointer-events: none;
    width: 100%;
    transition: opacity 0.4s ease;
  }

  @media (min-width: 640px) {
    .masonry-item {
      width: calc(50% - 3px);
    }
  }
  @media (min-width: 768px) {
    .masonry-item {
      width: calc(33.333% - 4px);
    }
  }
  @media (min-width: 1280px) {
    .masonry-item {
      width: calc(25% - 4.5px);
    }
  }

  .masonry-item:global(.layout-ready) {
    opacity: 1;
    pointer-events: auto;
    transition:
      opacity 0.4s ease,
      top 0.3s ease,
      left 0.3s ease,
      width 0.3s ease;
  }

  .card-wrapper {
    position: relative;
    overflow: hidden;
    cursor: pointer;
  }

  .card-image {
    width: 100%;
    height: auto;
    display: block;
    object-fit: cover;
    transition:
      transform 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94),
      filter 0.4s ease;
    will-change: transform;
  }

  .card-wrapper:hover .card-image {
    transform: scale(1.04);
    filter: brightness(0.72);
  }

  /* ── Overlay ── */
  .card-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 12px;
    opacity: 0;
    transition: opacity 0.35s ease;
    pointer-events: none;
  }

  .card-wrapper:hover .card-overlay {
    opacity: 1;
    pointer-events: auto;
  }

  /* Top row */
  .overlay-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .tag-pill {
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #fff;
    background: rgba(255, 255, 255, 0.18);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    border: 1px solid rgba(255, 255, 255, 0.25);
    padding: 3px 8px;
    border-radius: 999px;
  }

  .resolution-text {
    font-size: 10px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.75);
    letter-spacing: 0.04em;
    background: rgba(0, 0, 0, 0.25);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    padding: 2px 7px;
    border-radius: 999px;
  }

  /* Center buttons */
  .overlay-center {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 10px;
  }

  .action-btn {
    width: 38px;
    height: 38px;
    background: rgba(255, 255, 255, 0.15);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.3);
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    border-radius: 50%;
    transition:
      background 0.2s ease,
      transform 0.2s ease;
  }

  .action-btn:hover {
    background: rgba(255, 255, 255, 0.32);
    transform: scale(1.1);
  }

  /* Bottom stats */
  .overlay-bottom {
    display: flex;
    align-items: center;
    gap: 8px;
    background: rgba(0, 0, 0, 0.28);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    padding: 5px 10px;
    border-radius: 999px;
  }

  .stat-item {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 10px;
    font-weight: 500;
    color: rgba(255, 255, 255, 0.8);
    letter-spacing: 0.03em;
  }

  .stat-icon {
    width: 11px;
    height: 11px;
    opacity: 0.75;
  }

  .free-badge {
    margin-left: auto;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.06em;
    color: #fff;
    background: rgba(255, 255, 255, 0.2);
    border: 1px solid rgba(255, 255, 255, 0.3);
    padding: 1px 8px;
    border-radius: 999px;
  }

  /* ── Mobile ── */
  @media (max-width: 640px) {
    .masonry-container {
      display: flex;
      flex-direction: column;
      gap: 6px;
      height: auto !important;
    }
    .masonry-item {
      width: 100% !important;
      position: relative !important;
      left: auto !important;
      top: auto !important;
      margin-bottom: 0;
    }
  }
</style>
