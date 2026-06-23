<script>
  import { page }          from "$app/stores";
  import { formatNumber }  from "$lib/formatNumber";
  import { formatFileSize } from "$lib/formatFilesize";
  import { cartStore }     from "$lib/stores/cartStore";
  import Loading           from "$lib/component/Loading.svelte";
  import { triggerSearch } from "$lib/stores/searchStore";
  import { goto }          from "$app/navigation";

  const PIXABAY_API_KEY = import.meta.env.VITE_PIXABAY_API_KEY;

  let imageDetails = null;
  let imageTag     = null;
  let loading      = true;
  let error        = null;
  let currentId    = null;
  let type         = "all";

  $: {
    const newId   = $page.url.searchParams.get("id");
    const newType = $page.url.searchParams.get("type") || "all";
    if (newId && (newId !== currentId || newType !== type)) {
      currentId = newId;
      type      = newType;
      loading   = true;
      imageDetails = null;
      error     = null;
      fetchMediaDetails(currentId, type);
    } else if (!newId) {
      currentId = null; loading = false; imageDetails = null;
      error = "ไม่พบ ID รูปภาพ/วิดีโอใน URL";
    }
  }

  async function fetchMediaDetails(id, mediaType) {
    loading = true; error = null; imageDetails = null;
    if (!id) { error = "ไม่พบ ID"; loading = false; return; }
    try {
      const url = mediaType === "video"
        ? `https://pixabay.com/api/videos/?key=${PIXABAY_API_KEY}&id=${id}`
        : `https://pixabay.com/api/?key=${PIXABAY_API_KEY}&id=${id}`;
      const res  = await fetch(url);
      if (!res.ok) { error = `ดึงข้อมูลไม่สำเร็จ (${res.status})`; return; }
      const data = await res.json();
      if (data.hits?.length > 0) {
        imageDetails = data.hits[0];
        if (!imageDetails.price) imageDetails.price = 29;
        fetchRelated(imageDetails, mediaType);
      } else {
        error = `ไม่พบข้อมูลสำหรับ ID: ${id}`;
      }
    } catch (e) {
      error = "เกิดข้อผิดพลาดในการดึงข้อมูล";
    } finally {
      loading = false;
    }
  }

  async function fetchRelated(details, mediaType) {
    if (!details?.tags) return;
    const tags = details.tags.split(",").map(t => t.trim()).filter(Boolean).slice(0, 3).join("+");
    if (!tags) return;
    try {
      const base = mediaType === "video" ? "https://pixabay.com/api/videos/" : "https://pixabay.com/api/";
      const res  = await fetch(`${base}?key=${PIXABAY_API_KEY}&q=${encodeURIComponent(tags)}&per_page=6&page=1`);
      const data = await res.json();
      imageTag   = (data.hits || []).filter(i => i.id !== details.id);
    } catch { imageTag = []; }
  }

  function convertSec(s) {
    if (typeof s !== "number" || s < 0) return "—";
    return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
  }

  function searchTag(tag) {
    triggerSearch(tag);
    goto('/');
  }
</script>

<div class="min-h-screen bg-[#f8f8f7]">
  <div class="max-w-[1400px] mx-auto px-6 sm:px-8 py-8">

    {#if loading}
      <Loading />

    {:else if error}
      <!-- Error state -->
      <div class="flex flex-col items-center justify-center py-32 gap-4">
        <div class="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center">
          <svg class="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p class="text-[15px] font-medium text-[#333]">{error}</p>
        <a href="/" class="mt-2 text-[12px] font-semibold uppercase tracking-widest text-[#111] border-b border-[#111] hover:opacity-60 transition-opacity">
          กลับหน้าแรก
        </a>
      </div>

    {:else if imageDetails}
      <!-- Breadcrumb -->
      <nav class="text-[11px] text-[#aaa] mb-7 flex items-center gap-2 tracking-wide uppercase">
        <a href="/" class="hover:text-[#111] transition-colors">หน้าแรก</a>
        <span>/</span>
        <span class="text-[#555]">{type === "video" ? "วีดีโอ" : "รูปภาพ"} #{imageDetails.id}</span>
      </nav>

      <!-- Main grid -->
      <div class="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-8 lg:gap-12 mb-8">

        <!-- Media panel -->
        <div class="bg-white border border-[#ebebeb] overflow-hidden flex items-center justify-center min-h-[360px]">
          {#if type === "video"}
            <video controls class="w-full max-h-[70vh] object-contain">
              <source src={imageDetails.videos?.large?.url} type="video/mp4" />
              Your browser does not support the video tag.
            </video>
          {:else}
            <img
              src={imageDetails.largeImageURL || imageDetails.webformatURL}
              alt={imageDetails.tags}
              class="w-full h-auto max-h-[70vh] object-contain"
              loading="lazy"
            />
          {/if}
        </div>

        <!-- Info panel -->
        <div class="flex flex-col gap-5">

          <!-- Title + author -->
          <div class="border-b border-[#ebebeb] pb-5">
            <h1 class="text-[22px] font-semibold text-[#111] capitalize mb-1 leading-snug">
              {imageDetails.tags.split(",")[0].trim() || "Untitled"}
            </h1>
            {#if imageDetails.user}
              <p class="text-[13px] text-[#888]">
                โดย
                <a
                  href="https://pixabay.com/users/{imageDetails.user}-{imageDetails.user_id}/"
                  target="_blank" rel="noopener noreferrer"
                  class="text-[#111] font-medium hover:underline"
                >{imageDetails.user}</a>
              </p>
            {/if}
          </div>

          <!-- Tags -->
          <div>
            <p class="text-[10px] font-semibold uppercase tracking-widest text-[#aaa] mb-2">Tags</p>
            <div class="flex flex-wrap gap-[6px]">
              {#each imageDetails.tags.split(",").map(t => t.trim()) as tag (tag)}
                <button
                  on:click={() => searchTag(tag)}
                  class="text-[11px] px-3 py-1 bg-[#f3f3f3] text-[#555] rounded-full hover:bg-[#111] hover:text-white transition-all duration-150 cursor-pointer border-none"
                >{tag}</button>
              {/each}
            </div>
          </div>

          <!-- Price -->
          <div class="border-t border-[#ebebeb] pt-5">
            <p class="text-[11px] uppercase tracking-widest text-[#aaa] mb-1">ราคา</p>
            <p class="text-[32px] font-bold text-[#111] leading-none mb-1">฿{imageDetails.price.toLocaleString()}</p>
            <p class="text-[11px] text-[#aaa]">ใบอนุญาตมาตรฐาน (Standard License)</p>
            <a href={imageDetails.pageURL} target="_blank" rel="noopener noreferrer"
              class="text-[11px] text-[#888] hover:text-[#111] underline transition-colors mt-1 inline-block">
              ดูบน Pixabay →
            </a>
          </div>

          <!-- Actions -->
          <div class="flex flex-col gap-3 mt-auto">
            <button
              on:click={() => cartStore.addItem({
                ...imageDetails,
                type: type === "video" ? "film" : (imageDetails.type || type)
              })}
              class="w-full py-3 bg-[#111] text-white text-[13px] font-semibold flex items-center justify-center gap-2 hover:bg-[#333] transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M3 1a1 1 0 000 2h1.22l.305 1.222a.997.997 0 00.01.042l1.358 5.43-.893.892C3.74 11.846 4.632 14 6.414 14H15a1 1 0 000-2H6.414l1-1H14a1 1 0 00.894-.553l3-6A1 1 0 0017 3H6.28l-.31-1.243A1 1 0 005 1H3zM16 16.5a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM6.5 18a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>
              </svg>
              เพิ่มในตะกร้า
            </button>
            <a
              href={imageDetails.largeImageURL || imageDetails.videos?.large?.url}
              download="pixabay-{imageDetails.id}"
              target="_blank" rel="noopener noreferrer"
              class="w-full py-3 border border-[#111] text-[#111] text-[13px] font-semibold flex items-center justify-center gap-2 hover:bg-[#111] hover:text-white transition-all duration-150 no-underline"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"/>
              </svg>
              ดาวน์โหลดตัวอย่าง
            </a>
          </div>
        </div>
      </div>

      <!-- Stats + Author row -->
      <div class="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-5 mb-10">

        <!-- Stats -->
        <div class="bg-white border border-[#ebebeb] p-6">
          <p class="text-[10px] font-semibold uppercase tracking-widest text-[#aaa] mb-4">รายละเอียด{type === "video" ? "วีดีโอ" : "รูปภาพ"}</p>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-4 text-[13px] text-[#555]">
            <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ID</span><span class="font-medium text-[#111]">{imageDetails.id}</span></div>
            <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ประเภท</span><span class="font-medium text-[#111] capitalize">{imageDetails.type || type}</span></div>
            {#if type === "video"}
              <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ความยาว</span><span class="font-medium text-[#111]">{convertSec(imageDetails.duration)}</span></div>
              <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ขนาดไฟล์</span><span class="font-medium text-[#111]">{formatFileSize(imageDetails.videos?.large?.size)}</span></div>
            {:else}
              <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ขนาด</span><span class="font-medium text-[#111]">{imageDetails.imageWidth}×{imageDetails.imageHeight}px</span></div>
              <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ขนาดไฟล์</span><span class="font-medium text-[#111]">{formatFileSize(imageDetails.imageSize)}</span></div>
            {/if}
            <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ยอดชม</span><span class="font-medium text-[#111]">{formatNumber(imageDetails.views)}</span></div>
            <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ดาวน์โหลด</span><span class="font-medium text-[#111]">{formatNumber(imageDetails.downloads)}</span></div>
            <div><span class="block text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">ถูกใจ</span><span class="font-medium text-[#111]">{formatNumber(imageDetails.likes)}</span></div>
          </div>
        </div>

        <!-- Author card -->
        {#if imageDetails.userImageURL && imageDetails.user}
          <div class="bg-white border border-[#ebebeb] p-6 flex items-center gap-4 min-w-[220px]">
            <img src={imageDetails.userImageURL} alt={imageDetails.user} class="w-14 h-14 rounded-full object-cover flex-shrink-0" />
            <div>
              <p class="text-[10px] text-[#aaa] uppercase tracking-wider mb-0.5">อัปโหลดโดย</p>
              <p class="text-[15px] font-semibold text-[#111]">{imageDetails.user}</p>
              <a
                href="https://pixabay.com/users/{imageDetails.user}-{imageDetails.user_id}/"
                target="_blank" rel="noopener noreferrer"
                class="text-[11px] text-[#888] hover:text-[#111] transition-colors"
              >ดูโปรไฟล์ →</a>
            </div>
          </div>
        {/if}
      </div>

      <!-- Related media -->
      {#if imageTag && imageTag.length > 0}
        <div>
          <div class="flex items-center gap-3 mb-5">
            <div class="flex-1 h-px bg-[#ebebeb]"></div>
            <span class="text-[11px] font-semibold tracking-widest uppercase text-[#aaa] whitespace-nowrap">
              {type === "video" ? "วีดีโอที่คล้ายกัน" : "รูปที่คล้ายกัน"}
            </span>
            <div class="flex-1 h-px bg-[#ebebeb]"></div>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-[6px]">
            {#each imageTag as item (item.id)}
              <a
                href="/product?id={item.id}{type === 'video' ? '&type=video' : ''}"
                class="relative block aspect-[4/3] overflow-hidden group no-underline"
              >
                {#if type === "video"}
                  <img src={item.videos?.tiny?.thumbnail} alt={item.tags} class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                  <div class="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <svg class="w-8 h-8 text-white drop-shadow" fill="currentColor" viewBox="0 0 20 20">
                      <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4.025a1 1 0 001.555.832l3-2.004a1 1 0 000-1.664l-3-2.004z" clip-rule="evenodd"/>
                    </svg>
                  </div>
                  <div class="absolute bottom-1.5 right-1.5 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-full">{convertSec(item.duration)}</div>
                {:else}
                  <img src={item.webformatURL} alt={item.tags} class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                {/if}
              </a>
            {/each}
          </div>
        </div>
      {/if}

    {:else}
      <!-- No data state -->
      <div class="flex flex-col items-center justify-center py-32 gap-4">
        <div class="w-16 h-16 rounded-full bg-[#f0f0f0] flex items-center justify-center">
          <svg class="w-8 h-8 text-[#ccc]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
          </svg>
        </div>
        <p class="text-[15px] font-medium text-[#555]">ไม่พบข้อมูลสำหรับ ID นี้</p>
        <a href="/" class="text-[12px] font-semibold uppercase tracking-widest text-[#111] border-b border-[#111] hover:opacity-60 transition-opacity">
          กลับหน้าแรก
        </a>
      </div>
    {/if}

  </div>
</div>
