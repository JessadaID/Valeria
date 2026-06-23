<script>
  import { createEventDispatcher } from "svelte";
  import { formatNumber } from "$lib/formatNumber";

  export let media;

  const dispatch = createEventDispatcher();

  function convertSecondsToMinutes(seconds) {
    if (typeof seconds !== "number" || seconds < 0) {
      return "0:00";
    }
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, "0")}`;
  }

  function handleMediaLoad() {
    dispatch("load");
  }
</script>

<div class="masonry-item">
  <div class="relative overflow-hidden cursor-pointer group">
    <div
      class="relative overflow-hidden bg-gray-50 rounded-lg"
      style="aspect-ratio: {media.width || 4} / {media.height || 3};"
    >
      <img
        src={media.thumbnailUrl || media.previewUrl}
        alt={media.tag || (media.type === "film" ? "วิดีโอ" : "รูปภาพ")}
        class="w-full h-full object-cover group-hover:scale-[1.04] group-hover:brightness-[0.72] transition-all duration-500 ease-out will-change-transform"
        on:load={handleMediaLoad}
        loading="lazy"
      />

      {#if media.type === "film" || media.type === "video"}
        <div
          class="absolute bottom-2 left-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded z-10 pointer-events-none"
        >
          {convertSecondsToMinutes(media.duration)}
        </div>
      {/if}

      <div
        class="absolute inset-0 flex flex-col justify-between p-3 opacity-0 group-hover:opacity-100 transition-opacity duration-300 ease-in-out pointer-events-none group-hover:pointer-events-auto z-10"
      >
        <div class="flex items-center justify-between">
          <span
            class="text-[10px] font-semibold tracking-[0.08em] uppercase text-white bg-white/20 backdrop-blur-md border border-white/25 px-2 py-0.5 rounded-full"
            >{media.type === "film" || media.type === "video"
              ? "video"
              : "photo"}</span
          >
          <span
            class="text-[10px] font-medium text-white/75 tracking-[0.04em] bg-black/25 backdrop-blur px-2 py-0.5 rounded-full"
            >{media.width} × {media.height}</span
          >
        </div>

        <div class="flex items-center justify-center gap-2.5">
          <a
            href={media.fullUrl}
            download={`pixabay-${media.pixabayId}-${media.tag.split(",")[0].trim()}.${media.fullUrl.split(".").pop()}`}
            target="_blank"
            rel="noopener noreferrer"
            class="w-11 h-11 bg-white/15 backdrop-blur-md border border-white/30 text-white flex items-center justify-center cursor-pointer rounded-full hover:bg-white/30 hover:scale-110 transition-all duration-200"
            aria-label="Download"
          >
            <svg
              class="w-5 h-5"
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
          </a>
        </div>
      </div>

      <!-- Persistent Download Button (Mobile/Tablet only) -->
      <a
        href={media.fullUrl}
        download={`pixabay-${media.pixabayId}-${media.tag.split(",")[0].trim()}.${media.fullUrl.split(".").pop()}`}
        target="_blank"
        rel="noopener noreferrer"
        class="md:hidden absolute bottom-2 right-2 w-9 h-9 bg-black/60 backdrop-blur-sm text-white rounded-full flex items-center justify-center hover:bg-black/80 transition-colors z-20"
        aria-label="Download"
      >
        <svg
          class="w-4 h-4"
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
      </a>
    </div>
  </div>
</div>
