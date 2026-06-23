<script>
  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();

  const fileTypes = [
    { id: "all", label: "ทั้งหมด" },
    { id: "photo", label: "รูปถ่าย" },
    { id: "illustration", label: "ภาพประกอบ" },
    { id: "vector", label: "เวกเตอร์" },
    { id: "video", label: "วีดีโอ" },
  ];

  const orientations = [
    { id: "all", label: "ทั้งหมด" },
    { id: "horizontal", label: "แนวนอน" },
    { id: "vertical", label: "แนวตั้ง" },
    { id: "square", label: "สี่เหลี่ยม" },
  ];

  const colorTones = [
    { id: "all", label: "ทั้งหมด", hex: null },
    { id: "red", label: "แดง", hex: "#d94040" },
    { id: "orange", label: "ส้ม", hex: "#e07c3a" },
    { id: "yellow", label: "เหลือง", hex: "#e6c629" },
    { id: "green", label: "เขียว", hex: "#3faf6e" },
    { id: "turquoise", label: "เทอร์ควอยซ์", hex: "#2ec1ac" },
    { id: "blue", label: "น้ำเงิน", hex: "#3a7fd4" },
    { id: "purple", label: "ม่วง/ไลแลค", hex: "#8b5cf6" },
    { id: "pink", label: "ชมพู", hex: "#ec4899" },
    { id: "white", label: "ขาว/อ่อน", hex: "#ffffff" },
    { id: "gray", label: "เทา", hex: "#8b8b8b" },
    { id: "black", label: "ดำ/เข้ม", hex: "#1a1a1a" },
    { id: "brown", label: "น้ำตาล", hex: "#92400e" },
    {
      id: "transparent",
      label: "โปร่งใส",
      hex: "repeating-conic-gradient(#ddd 0% 25%, #fff 0% 50%)",
    },
  ];

  const resolutions = [
    { id: "all", label: "ทั้งหมด" },
    { id: "hd", label: "1080p" },
    { id: "fhd", label: "2K" },
    { id: "4k", label: "4K" },
  ];

  let selectedType = "all";
  let selectedOrientation = "all";
  let selectedColor = "all";
  let selectedResolution = "all";
  let keyword = "";
  let isExpandedColors = false;
  let isMobileCollapsed = true;

  export let loading = false;

  function search() {
    dispatch("search", {
      type: selectedType,
      orientation: selectedOrientation,
      color: selectedColor,
      resolution: selectedResolution,
      keyword: keyword.trim(),
    });
  }

  function reset() {
    selectedType = "all";
    selectedOrientation = "all";
    selectedColor = "all";
    selectedResolution = "all";
    keyword = "";
    search();
  }

  /**
   * @param {KeyboardEvent} e
   */
  function handleKeydown(e) {
    if (e.key === "Enter") search();
  }
</script>

<aside
  class="w-full lg:w-full shrink-0 static lg:sticky lg:top-6 lg:self-start"
>
  <!-- Mobile Toggle Button -->
  <button
    class="w-full lg:hidden flex items-center justify-between py-2.5 px-4 bg-white border border-[#e0e0e0] rounded-md text-[13px] font-semibold text-[#111] mb-4 transition-colors hover:bg-gray-50 cursor-pointer"
    on:click={() => (isMobileCollapsed = !isMobileCollapsed)}
  >
    <div class="flex items-center gap-2">
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
      >
        <path d="M4 6h16M4 12h10M4 18h7" />
      </svg>
      <span>ตัวกรองการค้นหา</span>
    </div>
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2.5"
      class="transition-transform duration-200 {isMobileCollapsed
        ? ''
        : 'rotate-180'}"
    >
      <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
  </button>

  <div class={isMobileCollapsed ? "hidden lg:block" : "block"}>
    <div class="flex items-baseline justify-between mb-5">
      <span class="text-[13px] font-bold tracking-[0.1em] uppercase text-[#111]"
        >ตัวกรอง</span
      >
      <button
        class="text-[11px] text-[#999] hover:text-[#111] bg-transparent border-none cursor-pointer p-0 tracking-[0.02em] transition-colors duration-150"
        on:click={reset}>ล้างทั้งหมด</button
      >
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
      <!-- Column 1: File types & Orientations -->
      <div class="flex flex-col gap-4">
        <div class="mb-1">
          <p
            class="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#aaa] mb-2.5"
          >
            ประเภทไฟล์
          </p>
          <div class="flex flex-wrap gap-1.5">
            {#each fileTypes as ft}
              <button
                class="text-[12px] font-medium py-[5px] px-[11px] border rounded-full cursor-pointer transition-all duration-150 {selectedType ===
                ft.id
                  ? 'bg-[#111] border-[#111] text-white'
                  : 'bg-white border-[#e0e0e0] text-[#555] hover:border-[#999] hover:text-[#111]'}"
                on:click={() => (selectedType = ft.id)}>{ft.label}</button
              >
            {/each}
          </div>
        </div>

        <div class="hidden lg:block h-px bg-[#ebebeb]"></div>

        <div class="mb-1">
          <p
            class="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#aaa] mb-2.5"
          >
            ทิศทางภาพ
          </p>
          <div class="grid grid-cols-2 gap-1.5">
            {#each orientations as o}
              <button
                class="flex flex-col items-center justify-center gap-1 py-1.5 xl:py-2 px-1 xl:px-2 border rounded-md cursor-pointer transition-all duration-150 {selectedOrientation ===
                o.id
                  ? 'border-[#111] bg-[#f5f5f5]'
                  : 'border-[#e0e0e0] hover:border-[#999] bg-white'}"
                on:click={() => {
                  selectedOrientation = o.id;
                }}
              >
                {#if o.id === "horizontal"}
                  <span
                    class="block w-5 h-3 border-[1.2px] rounded-[1px] transition-colors duration-150 {selectedOrientation ===
                    o.id
                      ? 'border-[#111]'
                      : 'border-[#bbb]'}"
                  ></span>
                {:else if o.id === "vertical"}
                  <span
                    class="block w-3 h-5 border-[1.2px] rounded-[1px] transition-colors duration-150 {selectedOrientation ===
                    o.id
                      ? 'border-[#111]'
                      : 'border-[#bbb]'}"
                  ></span>
                {:else if o.id === "square"}
                  <span
                    class="block w-3.5 h-3.5 border-[1.2px] rounded-[1px] transition-colors duration-150 {selectedOrientation ===
                    o.id
                      ? 'border-[#111]'
                      : 'border-[#bbb]'}"
                  ></span>
                {:else}
                  <span class="block flex gap-[2px] items-end">
                    <span
                      class="w-[7px] h-[11px] border-[1.2px] rounded-[1px] transition-colors duration-150 {selectedOrientation ===
                      o.id
                        ? 'border-[#111]'
                        : 'border-[#bbb]'}"
                    ></span>
                    <span
                      class="w-[7px] h-[14px] border-[1.2px] rounded-[1px] transition-colors duration-150 {selectedOrientation ===
                      o.id
                        ? 'border-[#111]'
                        : 'border-[#bbb]'}"
                    ></span>
                    <span
                      class="w-[7px] h-[8px] border-[1.2px] rounded-[1px] transition-colors duration-150 {selectedOrientation ===
                      o.id
                        ? 'border-[#111]'
                        : 'border-[#bbb]'}"
                    ></span>
                  </span>
                {/if}
                <span
                  class="text-[10px] font-medium text-[#555] tracking-[0.03em]"
                  >{o.label}</span
                >
              </button>
            {/each}
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-2">
        <div class="mb-1">
          <p
            class="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#aaa] mb-2.5"
          >
            โทนสีหลัก
          </p>
          <div class="flex flex-wrap gap-[7px]">
            {#each isExpandedColors ? colorTones : colorTones.slice(0, 6) as c}
              <button
                class="w-7 h-7 rounded-full border-2 cursor-pointer relative flex items-center justify-center bg-[#f0f0f0] transition-all duration-150 hover:scale-[1.15] {selectedColor ===
                c.id
                  ? 'border-[#111] scale-[1.25] hover:scale-[1.25] z-10'
                  : c.id === 'white' || c.id === 'transparent'
                    ? 'border-[#ddd]'
                    : 'border-transparent'}"
                title={c.label}
                aria-label={c.label}
                on:click={() => (selectedColor = c.id)}
                style={c.hex ? `background:${c.hex}` : ""}
              >
                {#if !c.hex}
                  <span
                    class="text-[7px] font-bold text-[#888] tracking-[-0.02em] leading-none text-center"
                    >All</span
                  >
                {/if}
              </button>
            {/each}

            {#if !isExpandedColors}
              <button
                class="w-7 h-7 rounded-full border border-[#e0e0e0] hover:border-[#999] bg-white flex items-center justify-center cursor-pointer transition-all duration-150 text-[10px] font-bold text-[#555] active:scale-95 hover:scale-[1.15]"
                on:click={() => (isExpandedColors = true)}
                title="ดูสีเพิ่มเติม"
                aria-label="ดูสีเพิ่มเติม"
              >
                ...
              </button>
            {:else}
              <button
                class="w-7 h-7 rounded-full border border-[#e0e0e0] hover:border-[#999] bg-white flex items-center justify-center cursor-pointer transition-all duration-150 text-[#555] active:scale-95 hover:scale-[1.15]"
                on:click={() => (isExpandedColors = false)}
                title="ย่อโทนสี"
                aria-label="ย่อโทนสี"
              >
                <svg
                  width="10"
                  height="10"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="3"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <polyline points="18 15 12 9 6 15"></polyline>
                </svg>
              </button>
            {/if}
          </div>
        </div>

        <div class="hidden lg:block h-px bg-[#ebebeb] my-2"></div>

        <div class="mb-1">
          <p
            class="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#aaa] mb-2.5"
          >
            ความละเอียดขั้นต่ำ
          </p>
          <div class="grid grid-cols-2 gap-0.5">
            {#each resolutions as r}
              <button
                class="flex items-center gap-[9px] w-full py-[7px] px-1.5 border-none cursor-pointer rounded transition-colors duration-150 {selectedResolution ===
                r.id
                  ? 'bg-[#f0f0f0]'
                  : 'bg-transparent hover:bg-[#f5f5f5]'}"
                on:click={() => (selectedResolution = r.id)}
              >
                <span
                  class="w-2 h-2 rounded-full border-[1.5px] shrink-0 transition-all duration-150 {selectedResolution ===
                  r.id
                    ? 'border-[#111] bg-[#111]'
                    : 'border-[#ccc] bg-transparent'}"
                ></span>
                <span
                  class="text-[12px] font-medium tracking-[0.01em] tabular-nums transition-colors duration-150 {selectedResolution ===
                  r.id
                    ? 'font-semibold text-[#111]'
                    : 'text-[#444]'}">{r.label}</span
                >
              </button>
            {/each}
          </div>
        </div>

        <div class="hidden lg:block h-px bg-[#ebebeb] my-2"></div>

        <div class="mb-1">
          <p
            class="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#aaa] mb-1"
          >
            คำค้นหา
          </p>
          <input
            class="w-full py-2 px-3 text-[12px] text-[#333] bg-white border border-[#e0e0e0] rounded-md outline-none transition-all duration-180 placeholder-[#bbb] focus:border-[#111] focus:shadow-[0_0_0_2px_rgba(0,0,0,0.06)] box-border"
            type="text"
            placeholder="เช่น nature, city, people..."
            bind:value={keyword}
            on:keydown={handleKeydown}
          />
        </div>

        <button
          class="w-full mt-2 flex items-center justify-center gap-2 py-2.5 bg-[#111] hover:bg-[#333] disabled:hover:bg-[#111] text-white text-[13px] font-semibold tracking-[0.06em] border-none rounded-md cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 transition-all duration-180"
          on:click={search}
          disabled={loading}
        >
          {#if loading}
            <span
              class="w-[13px] h-[13px] border-2 border-white/30 border-t-white rounded-full animate-spin inline-block"
            ></span>
            <span>กำลังค้นหา...</span>
          {:else}
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <circle cx="10" cy="10" r="7" /><path d="M21 21l-6-6" />
            </svg>
            <span>ค้นหา</span>
          {/if}
        </button>
      </div>
    </div>
  </div>
</aside>
