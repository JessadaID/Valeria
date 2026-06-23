<script>
    import { onMount } from "svelte";
    import { supabase } from "$lib/supabaseClient";
    import Loading from "$lib/component/Loading.svelte";

    let orders = [];
    let loading = true;
    let error = null;
    let currentUser = null;
    let expandedOrders = new Set();

    async function checkUser() {
        const {
            data: { user },
        } = await supabase.auth.getUser();
        currentUser = user;
    }

    async function fetchOrders() {
        loading = true;
        error = null;

        if (!currentUser) return;

        try {
            const { data: orderData, error: orderError } = await supabase
                .from("orders")
                .select("*, order_items(*)")
                .eq("user_id", currentUser.id)
                .order("created_at", { ascending: false });

            if (orderError) {
                throw orderError;
            }

            if (orderData && orderData.length > 0) {
                const processedOrders = await Promise.all(
                    orderData.map(async (order) => {
                        if (order.order_items && order.order_items.length > 0) {
                            const processedItems = await Promise.all(
                                order.order_items.map(async (item) => {
                                    if (item.image_id) {
                                        try {
                                            const pixabayApiKey = import.meta
                                                .env.VITE_PIXABAY_API_KEY;

                                            const isVideo =
                                                item.type === "film";
                                            const endpoint = isVideo
                                                ? "videos/"
                                                : "";
                                            const pixabayUrl = `https://pixabay.com/api/${endpoint}?key=${pixabayApiKey}&id=${item.image_id}`;
                                            const response =
                                                await fetch(pixabayUrl);
                                            const pixabayData =
                                                await response.json();
                                            if (
                                                pixabayData.hits &&
                                                pixabayData.hits.length > 0
                                            ) {
                                                const hit = pixabayData.hits[0];
                                                item.tag =
                                                    hit.tags ||
                                                    item.tag ||
                                                    "ไม่ระบุชื่อสินค้า";

                                                if (isVideo) {
                                                    item.imageUrl =
                                                        hit.videos?.tiny?.thumbnail;
                                                    item.thumbnailUrl =
                                                        hit.videos?.tiny?.thumbnail;
                                                } else {
                                                    item.imageUrl =
                                                        hit.webformatURL;
                                                    item.thumbnailUrl =
                                                        hit.previewURL;
                                                }
                                            } else {
                                                item.imageUrl =
                                                    "https://via.placeholder.com/400x300";
                                                item.thumbnailUrl =
                                                    "https://via.placeholder.com/150x100";
                                            }
                                        } catch (imageError) {
                                            console.warn(
                                                "Failed to fetch image:",
                                                imageError,
                                            );
                                            item.imageUrl =
                                                "https://via.placeholder.com/400x300";
                                            item.thumbnailUrl =
                                                "https://via.placeholder.com/150x100";
                                        }
                                    } else {
                                        item.imageUrl =
                                            "https://via.placeholder.com/400x300";
                                        item.thumbnailUrl =
                                            "https://via.placeholder.com/150x100";
                                    }
                                    return item;
                                }),
                            );
                            order.order_items = processedItems;
                        }
                        return order;
                    }),
                );
                orders = processedOrders;
            } else {
                orders = [];
            }
        } catch (err) {
            error = err.message;
            console.error("Error fetching orders:", err);
        } finally {
            loading = false;
        }
    }

    onMount(() => {
        checkUser().then(() => fetchOrders());
    });

    function toggleOrderExpansion(orderId) {
        if (expandedOrders.has(orderId)) {
            expandedOrders.delete(orderId);
        } else {
            expandedOrders.add(orderId);
        }
        expandedOrders = expandedOrders;
    }

    function formatDate(dateString) {
        if (!dateString) return "N/A";
        return new Date(dateString).toLocaleDateString("th-TH", {
            year: "numeric",
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    }

    function formatPrice(price) {
        if (typeof price !== "number") return "฿0.00";
        return `฿${price.toLocaleString("th-TH", { minimumFractionDigits: 2 })}`;
    }

    function getStatusClasses(status) {
        switch (status?.toLowerCase()) {
            case "paid":
            case "ชำระเงินแล้ว":
                return "bg-emerald-50 text-emerald-700 border-emerald-200/60";
            case "cancelled":
            case "ยกเลิก":
                return "bg-rose-50 text-rose-700 border-rose-200/60";
            case "awaiting_payment":
            case "รอชำระเงิน":
                return "bg-amber-50 text-amber-700 border-amber-200/60";
            default:
                return "bg-slate-50 text-slate-700 border-slate-200/60";
        }
    }

    function getStatusname(status) {
        switch (status?.toLowerCase()) {
            case "paid":
                return "ชำระเงินแล้ว";
            case "cancelled":
                return "ยกเลิก";
            case "awaiting_payment":
                return "รอชำระเงิน";
            default:
                return status || "ไม่ระบุสถานะ";
        }
    }

    function shortId(id) {
        if (!id) return "";
        return id.split("-")[0].toUpperCase();
    }
</script>

<div class="min-h-screen bg-[#f8f8f7]">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <!-- Title Section with elegant border and breadcrumbs -->
        <div
            class="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-8 border-b border-[#e4e4e4]"
        >
            <div>
                <h1
                    class="text-2xl font-semibold text-slate-900 tracking-wide font-sans"
                >
                    ประวัติการสั่งซื้อ
                </h1>
                <p
                    class="text-xs text-slate-500 mt-1 uppercase tracking-widest font-sans"
                >
                    Order History & Details
                </p>
            </div>
            <div
                class="flex items-center gap-2 mt-4 md:mt-0 text-xs text-slate-500 font-sans"
            >
                <a href="/" class="hover:text-violet-600 transition-colors"
                    >หน้าแรก</a
                >
                <span>/</span>
                <a
                    href="/profile"
                    class="hover:text-violet-600 transition-colors">โปรไฟล์</a
                >
                <span>/</span>
                <span class="text-slate-800 font-medium"
                    >ประวัติการสั่งซื้อ</span
                >
            </div>
        </div>

        {#if loading}
            <div
                class="bg-white rounded-2xl border border-[#e4e4e4] p-12 text-center"
            >
                <Loading />
                <p
                    class="text-xs text-slate-400 uppercase tracking-widest mt-4"
                >
                    กำลังโหลดประวัติการสั่งซื้อ...
                </p>
            </div>
        {:else if error}
            <div class="bg-white rounded-2xl border border-red-200 p-8">
                <div class="flex items-start gap-4">
                    <div
                        class="flex-shrink-0 w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center"
                    >
                        <svg
                            class="w-6 h-6"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="1.8"
                            viewBox="0 0 24 24"
                        >
                            <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                            />
                        </svg>
                    </div>
                    <div>
                        <h3
                            class="text-sm font-semibold text-slate-800 tracking-wide"
                        >
                            เกิดข้อผิดพลาด
                        </h3>
                        <p class="text-xs text-red-500 mt-1">{error}</p>
                    </div>
                </div>
            </div>
        {:else if !currentUser?.id}
            <div
                class="bg-white rounded-2xl border border-[#e4e4e4] p-16 text-center shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
            >
                <div
                    class="w-16 h-16 bg-slate-50 text-slate-400 border border-slate-100 rounded-full flex items-center justify-center mx-auto mb-6"
                >
                    <svg
                        class="w-8 h-8"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                        />
                    </svg>
                </div>
                <h3
                    class="text-lg font-semibold text-slate-800 mb-2 tracking-wide"
                >
                    กรุณาเข้าสู่ระบบ
                </h3>
                <p class="text-xs text-slate-500 mb-6">
                    เพื่อดูประวัติการสั่งซื้อของคุณ
                </p>
                <a
                    href="/login"
                    class="inline-flex items-center justify-center px-6 py-2.5 text-xs font-bold tracking-wider uppercase rounded-lg text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm cursor-pointer"
                >
                    เข้าสู่ระบบ
                </a>
            </div>
        {:else if orders.length === 0}
            <div
                class="bg-white rounded-2xl border border-[#e4e4e4] p-16 text-center shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
            >
                <div
                    class="w-16 h-16 bg-slate-50 text-slate-400 border border-slate-100 rounded-full flex items-center justify-center mx-auto mb-6"
                >
                    <svg
                        class="w-8 h-8"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        viewBox="0 0 24 24"
                    >
                        <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                        />
                    </svg>
                </div>
                <h3
                    class="text-lg font-semibold text-slate-800 mb-2 tracking-wide"
                >
                    ไม่พบประวัติการสั่งซื้อ
                </h3>
                <p class="text-xs text-slate-500 mb-6">
                    เมื่อคุณทำการสั่งซื้อแล้ว รายการจะแสดงที่นี่
                </p>
                <a
                    href="/"
                    class="inline-flex items-center justify-center px-6 py-2.5 text-xs font-bold tracking-wider uppercase rounded-lg text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm cursor-pointer"
                >
                    เริ่มช็อปปิ้ง
                </a>
            </div>
        {:else}
            <div class="space-y-6">
                {#each orders as order (order.id)}
                    <div
                        class="bg-white rounded-2xl border border-[#e4e4e4] overflow-hidden hover:shadow-[0_4px_20px_rgba(0,0,0,0.03)] transition-all duration-300"
                    >
                        <div class="p-6 bg-[#fcfcfb] border-b border-[#e4e4e4]">
                            <div
                                class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                            >
                                <div class="flex items-center gap-4">
                                    <div
                                        class="w-10 h-10 bg-violet-50 text-violet-600 rounded-xl flex items-center justify-center border border-violet-100"
                                    >
                                        <svg
                                            class="w-5 h-5"
                                            fill="none"
                                            stroke="currentColor"
                                            stroke-width="1.8"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                stroke-linecap="round"
                                                stroke-linejoin="round"
                                                d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                                            />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3
                                            class="text-base font-semibold text-slate-800 tracking-wide"
                                        >
                                            คำสั่งซื้อเมื่อ {" "}
                                            {formatDate(order.created_at)}
                                        </h3>
                                    </div>
                                </div>

                                <div class="flex items-center gap-4">
                                    <span
                                        class="inline-flex items-center px-3 py-1.5 rounded-xl text-xs font-semibold uppercase tracking-wider border {getStatusClasses(
                                            order.status,
                                        )}"
                                    >
                                        {getStatusname(order.status)}
                                    </span>
                                    <div class="text-right">
                                        <div
                                            class="text-xl font-bold text-slate-850 tracking-wide"
                                        >
                                            {formatPrice(
                                                order.total_amount || 0,
                                            )}
                                        </div>
                                        <div
                                            class="text-[11px] text-slate-400 font-medium mt-0.5"
                                        >
                                            ทั้งหมด {order.order_items
                                                ?.length || 0} รายการ
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="flex items-center mt-2">
                                <button
                                    class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-violet-600 hover:text-violet-800 hover:bg-violet-50/50 rounded-lg transition-colors duration-200 cursor-pointer"
                                    on:click={() =>
                                        toggleOrderExpansion(order.id)}
                                >
                                    {expandedOrders.has(order.id)
                                        ? "ซ่อนรายละเอียด"
                                        : "ดูรายละเอียด"}
                                    <svg
                                        class="w-3.5 h-3.5 transform transition-transform duration-200 {expandedOrders.has(
                                            order.id,
                                        )
                                            ? 'rotate-180'
                                            : ''}"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="2"
                                        viewBox="0 0 24 24"
                                    >
                                        <path
                                            stroke-linecap="round"
                                            stroke-linejoin="round"
                                            d="M19.5 8.25l-7.5 7.5-7.5-7.5"
                                        />
                                    </svg>
                                </button>
                            </div>
                        </div>

                        <div class="p-2">
                            {#if order.order_items && order.order_items.length > 0}
                                {#if expandedOrders.has(order.id)}
                                    <div class="p-4 space-y-2">
                                        <span
                                            class="text-[10px] text-slate-400 font-mono block tracking-wider uppercase mb-1"
                                        >
                                            รหัสคำสั่งซื้อแบบเต็ม: {order.id}
                                        </span>

                                        {#each order.order_items as item}
                                            <div
                                                class="border-b border-[#e4e4e4] last:border-b-0 py-3.5 bg-white transition-colors duration-150"
                                            >
                                                <div
                                                    class="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr] items-center gap-4 text-xs"
                                                >
                                                    <!-- Column 1: Image & Title/ID -->
                                                    <div class="flex items-center gap-4 min-w-0">
                                                        <img
                                                            src={item.thumbnailUrl}
                                                            alt={item.tag || "Product"}
                                                            class="w-16 h-16 rounded-lg object-cover border border-[#e4e4e4] cursor-pointer transition-transform duration-200 group-hover:scale-102 flex-shrink-0"
                                                            loading="lazy"
                                                        />
                                                        <div class="min-w-0">
                                                            <h4 class="font-semibold text-slate-800 capitalize truncate">
                                                                {item.tag?.split(",")[0]?.trim() || "รายการดาวน์โหลดดิจิทัล"}
                                                            </h4>
                                                            <p class="text-[10px] text-slate-400 font-mono mt-0.5">
                                                                ID: {item.image_id || item.id}
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <!-- Column 2: Quantity & Unit Price -->
                                                    <div class="text-left md:text-center text-slate-500 space-y-0.5">
                                                        <p><span class="font-medium text-slate-700">จำนวน:</span> {item.quantity || 1}</p>
                                                        <p class="text-[11px] text-slate-400">ราคา: {formatPrice(item.price || 0)}</p>
                                                    </div>

                                                    <!-- Column 3: Total Price -->
                                                    <div class="text-left md:text-right flex flex-col md:items-end">
                                                        <span class="text-[10px] uppercase text-slate-400 font-medium tracking-wider">ราคารวม</span>
                                                        <span class="font-bold text-slate-800 text-sm mt-0.5">
                                                            {formatPrice((item.quantity || 1) * (item.price || 0))}
                                                        </span>
                                                    </div>
                                                </div>
                                            </div>
                                        {/each}
                                    </div>
                                {/if}
                            {:else}
                                <p
                                    class="text-slate-400 italic text-center py-4 text-xs"
                                >
                                    ไม่มีรายการสินค้า
                                </p>
                            {/if}
                        </div>
                    </div>
                {/each}
            </div>
        {/if}
    </div>
</div>
