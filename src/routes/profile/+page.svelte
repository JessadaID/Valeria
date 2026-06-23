<script>
  import { supabase } from "$lib/supabaseClient";
  import { StoreUser as authStore } from "$lib/stores/userStore";
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { successAlert, warningAlert, errorAlert } from "$lib/alertUtils";

  let userProfile = null;
  let isLoading = false;
  let showModal = false;
  let name = "";

  const unsubscribe = authStore.subscribe((storeState) => {
    if (storeState && storeState.user) {
      userProfile = storeState.user;
      name = userProfile?.user_metadata?.username || "";
    } else {
      userProfile = null;
    }
  });

  onMount(() => {
    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  });
  let showPasswordModal = false;
  let oldPassword = "";
  let newPassword = "";
  let confirmNewPassword = "";
  let isUpdatingPassword = false;

  function handleChangePassword() {
    showPasswordModal = true;
  }

  async function handleUpdatePassword() {
    if (!oldPassword || !newPassword || !confirmNewPassword) {
      warningAlert("กรุณากรอกข้อมูลให้ครบทุกช่อง");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      warningAlert("รหัสผ่านใหม่และการยืนยันรหัสผ่านไม่ตรงกัน");
      return;
    }
    if (newPassword.length < 6) {
      warningAlert("รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร");
      return;
    }

    try {
      isUpdatingPassword = true;

      // Verify old password by signing in again
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: userProfile?.email || "",
        password: oldPassword,
      });

      if (signInError) {
        errorAlert("รหัสผ่านเดิมไม่ถูกต้อง");
        return;
      }

      // If verification succeeds, update password
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        errorAlert("เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน: " + error.message);
      } else {
        successAlert("เปลี่ยนรหัสผ่านสำเร็จ");
        showPasswordModal = false;
        oldPassword = "";
        newPassword = "";
        confirmNewPassword = "";
      }
    } catch (err) {
      errorAlert("เกิดข้อผิดพลาด: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      isUpdatingPassword = false;
    }
  }

  async function handleUpdateProfile() {
    const {
      data: { user },
      error,
    } = await supabase.auth.updateUser({
      data: {
        username: name,
      },
    });
    if (error) {
      errorAlert("เกิดข้อผิดพลาดในการอัปเดตโปรไฟล์: " + error.message);
      return;
    } else {
      authStore.updateUser(user);
      userProfile = user;
      successAlert("อัปเดตโปรไฟล์สำเร็จ");
    }
    showModal = false;
  }

  function handleMyOrders() {
    goto("/profile/myorder");
  }

  async function logout() {
    try {
      isLoading = true;
      await supabase.auth.signOut();
      authStore.clearUser();
      goto("/login");
    } catch (error) {
      errorAlert("เกิดข้อผิดพลาดในการออกจากระบบ: " + error.message);
    } finally {
      isLoading = false;
    }
  }

  function getInitials(name) {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }

  function getUserDisplayName() {
    if (!userProfile) return "";
    return (
      userProfile.user_metadata?.username ||
      userProfile.user_metadata?.name ||
      (userProfile.user_metadata?.firstName &&
      userProfile.user_metadata?.lastName
        ? `${userProfile.user_metadata.firstName} ${userProfile.user_metadata.lastName}`
        : userProfile.email?.split("@")[0]) ||
      "ผู้ใช้"
    );
  }
</script>

<div class="min-h-screen bg-[#f8f8f7]">
  {#if userProfile}
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <!-- Title Section with elegant border and breadcrumbs -->
      <div class="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-8 border-b border-[#e4e4e4]">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900 tracking-wide">บัญชีของฉัน</h1>
          <p class="text-xs text-slate-500 mt-1 uppercase tracking-widest">My Profile & Account Settings</p>
        </div>
        <div class="flex items-center gap-2 mt-4 md:mt-0 text-xs text-slate-500">
          <a href="/" class="hover:text-violet-600 transition-colors">หน้าแรก</a>
          <span>/</span>
          <span class="text-slate-800 font-medium">โปรไฟล์</span>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-1">
          <div
            class="bg-white rounded-2xl border border-[#e4e4e4] overflow-hidden shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
          >
            <!-- Dark Premium Header (No Gradients) -->
            <div
              class="bg-[#18181b] px-6 py-10 text-center relative overflow-hidden"
            >
              <!-- Subtle radial gradient highlight for premium touch -->
              <div class="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-zinc-800/30 via-transparent to-transparent pointer-events-none"></div>
              
              <div
                class="w-24 h-24 mx-auto bg-white rounded-full flex items-center justify-center text-2xl font-bold text-slate-800 mb-4 shadow-[0_4px_20px_rgba(0,0,0,0.15)] border-2 border-white/20 relative z-10"
              >
                {getInitials(getUserDisplayName())}
              </div>
              <h2 class="text-lg font-semibold text-white mb-1 tracking-wide relative z-10">
                {getUserDisplayName()}
              </h2>
              <p class="text-zinc-400 text-xs tracking-wider relative z-10">{userProfile.email}</p>
            </div>

            <div class="p-6 space-y-4">
              <div class="flex items-center text-xs tracking-wider text-slate-600">
                <svg
                  class="w-5 h-5 text-slate-400 mr-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="1.8"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                  />
                </svg>
                <span>สมาชิกตั้งแต่ 2024</span>
              </div>

              {#if userProfile.phone}
                <div class="flex items-center text-xs tracking-wider text-slate-600">
                  <svg
                    class="w-5 h-5 text-slate-400 mr-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.8"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                  <span>{userProfile.phone}</span>
                </div>
              {/if}

              <div class="flex items-center text-xs tracking-wider text-emerald-600 font-medium">
                <svg
                  class="w-5 h-5 text-emerald-500 mr-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <span>บัญชีได้รับการยืนยัน</span>
              </div>
            </div>
          </div>
        </div>

        <div class="lg:col-span-2 space-y-6">
          <div
            class="bg-white rounded-2xl border border-[#e4e4e4] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
          >
            <h3 class="text-sm font-semibold tracking-[0.1em] uppercase text-slate-400 mb-6">
              การดำเนินการด่วน
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <!-- Orders -->
              <button
                on:click={handleMyOrders}
                class="group flex items-center p-4 rounded-xl border border-[#e4e4e4] hover:border-violet-600 hover:bg-violet-50/10 transition-all duration-300 bg-white text-left"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 bg-slate-50 text-slate-600 rounded-lg flex items-center justify-center group-hover:bg-violet-50 group-hover:text-violet-600 transition-colors duration-300"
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
                      stroke-width="1.8"
                      d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                    />
                  </svg>
                </div>
                <div class="ml-4">
                  <h4 class="font-medium text-slate-800 text-sm tracking-wide">ออเดอร์ของฉัน</h4>
                  <p class="text-[11px] text-slate-400 tracking-wider mt-0.5">ดูประวัติการสั่งซื้อของคุณ</p>
                </div>
              </button>

              <!-- Edit Profile -->
              <button
                on:click={() => (showModal = true)}
                class="group flex items-center p-4 rounded-xl border border-[#e4e4e4] hover:border-violet-600 hover:bg-violet-50/10 transition-all duration-300 bg-white text-left"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 bg-slate-50 text-slate-600 rounded-lg flex items-center justify-center group-hover:bg-violet-50 group-hover:text-violet-600 transition-colors duration-300"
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
                      stroke-width="1.8"
                      d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                    />
                  </svg>
                </div>
                <div class="ml-4">
                  <h4 class="font-medium text-slate-800 text-sm tracking-wide">แก้ไขโปรไฟล์</h4>
                  <p class="text-[11px] text-slate-400 tracking-wider mt-0.5">อัปเดตข้อมูลส่วนตัวของคุณ</p>
                </div>
              </button>

              <!-- Change Password -->
              <button
                on:click={handleChangePassword}
                class="group flex items-center p-4 rounded-xl border border-[#e4e4e4] hover:border-violet-600 hover:bg-violet-50/10 transition-all duration-300 bg-white text-left"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 bg-slate-50 text-slate-600 rounded-lg flex items-center justify-center group-hover:bg-violet-50 group-hover:text-violet-600 transition-colors duration-300"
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
                      stroke-width="1.8"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                </div>
                <div class="ml-4">
                  <h4 class="font-medium text-slate-800 text-sm tracking-wide">เปลี่ยนรหัสผ่าน</h4>
                  <p class="text-[11px] text-slate-400 tracking-wider mt-0.5">อัปเดตรหัสผ่านใหม่</p>
                </div>
              </button>

              <!-- Logout -->
              <button
                on:click={logout}
                class="group flex items-center p-4 rounded-xl border border-[#e4e4e4] hover:border-red-600 hover:bg-red-50/10 transition-all duration-300 bg-white text-left"
              >
                <div
                  class="flex-shrink-0 w-12 h-12 bg-slate-50 text-slate-600 rounded-lg flex items-center justify-center group-hover:bg-red-50 group-hover:text-red-600 transition-colors duration-300"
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
                      stroke-width="1.8"
                      d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                    />
                  </svg>
                </div>
                <div class="ml-4">
                  <h4 class="font-medium text-slate-800 text-sm tracking-wide">
                    {isLoading ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
                  </h4>
                  <p class="text-[11px] text-slate-400 tracking-wider mt-0.5">ลงชื่อออกจากระบบ</p>
                </div>
              </button>
            </div>
          </div>

          <div
            class="bg-white rounded-2xl border border-[#e4e4e4] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
          >
            <h3 class="text-sm font-semibold tracking-[0.1em] uppercase text-slate-400 mb-6">
              ข้อมูลบัญชี
            </h3>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="space-y-5">
                <div>
                  <label class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-1"
                    >ชื่อผู้ใช้</label
                  >
                  <p class="text-sm font-medium text-slate-800">
                    {getUserDisplayName()}
                  </p>
                </div>

                <div>
                  <label class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-1"
                    >อีเมล</label
                  >
                  <p class="text-sm font-medium text-slate-800">{userProfile.email || "ไม่ระบุ"}</p>
                </div>
              </div>

              <div class="space-y-5">
                {#if userProfile.user_metadata?.firstName && userProfile.user_metadata?.lastName}
                  <div>
                    <label class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-1"
                      >ชื่อ-นามสกุล</label
                    >
                    <p class="text-sm font-medium text-slate-800">
                      {userProfile.user_metadata.firstName}
                      {userProfile.user_metadata.lastName}
                    </p>
                  </div>
                {/if}

                <div>
                  <label class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-1"
                    >เบอร์โทรศัพท์</label
                  >
                  <p class="text-sm font-medium text-slate-800">{userProfile.phone || "ไม่ระบุ"}</p>
                </div>
              </div>
            </div>
          </div>

          <div
            class="bg-white rounded-2xl border border-[#e4e4e4] p-6 shadow-[0_2px_8px_rgba(0,0,0,0.02)]"
          >
            <h3 class="text-sm font-semibold tracking-[0.1em] uppercase text-slate-400 mb-6">
              ความปลอดภัย
            </h3>

            <div class="space-y-4">
              <div
                class="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-xl"
              >
                <div class="flex items-center">
                  <svg
                    class="w-5 h-5 text-emerald-500 mr-3"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path
                      fill-rule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                      clip-rule="evenodd"
                    />
                  </svg>
                  <div>
                    <p class="text-xs font-semibold text-slate-800 tracking-wide">
                      อีเมลได้รับการยืนยัน
                    </p>
                    <p class="text-[11px] text-slate-400 mt-0.5 tracking-wider">บัญชีของคุณปลอดภัยแล้ว</p>
                  </div>
                </div>
              </div>

              <div
                class="flex items-center justify-between p-4 bg-slate-50/50 border border-slate-100 rounded-xl"
              >
                <div class="flex items-center">
                  <svg
                    class="w-5 h-5 text-slate-500 mr-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.8"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                    />
                  </svg>
                  <div>
                    <p class="text-xs font-semibold text-slate-800 tracking-wide">รหัสผ่าน</p>
                    <p class="text-[11px] text-slate-400 mt-0.5 tracking-wider">
                      ความปลอดภัยของบัญชี
                    </p>
                  </div>
                </div>
                <button
                  on:click={handleChangePassword}
                  class="text-violet-600 hover:text-violet-800 font-semibold text-xs tracking-wider uppercase transition-colors"
                >
                  เปลี่ยนรหัสผ่าน
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  {:else}
    <div class="max-w-md mx-auto px-4 py-20">
      <div class="bg-white rounded-2xl border border-[#e4e4e4] p-8 text-center shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
        <div
          class="mx-auto w-16 h-16 bg-slate-50 text-slate-400 border border-slate-100 rounded-full flex items-center justify-center mb-6"
        >
          <svg
            class="w-8 h-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.8"
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
        </div>
        <h2 class="text-xl font-semibold text-slate-800 mb-2 tracking-wide">ยินดีต้อนรับสู่ Valeria</h2>
        <p class="text-xs text-slate-500 mb-8 max-w-xs mx-auto leading-relaxed">
          เข้าสู่ระบบเพื่อเข้าถึงข้อมูลส่วนตัว จัดการคำสั่งซื้อ และติดตามภาพถ่ายหรือวิดีโอที่คุณดาวน์โหลด
        </p>
        <div class="flex flex-col gap-3">
          <a
            href="/login"
            class="w-full inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-semibold rounded-lg text-white bg-violet-600 hover:bg-violet-700 transition-colors shadow-sm"
          >
            เข้าสู่ระบบ
          </a>
          <a
            href="/signup"
            class="w-full inline-flex items-center justify-center px-6 py-3 border border-[#e4e4e4] text-sm font-semibold rounded-lg text-slate-700 bg-white hover:bg-slate-50 hover:border-slate-300 transition-all duration-200"
          >
            สมัครสมาชิก
          </a>
        </div>
      </div>
    </div>
  {/if}
</div>

{#if showModal}
  <div
    class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    role="button"
    tabindex="-1"
    on:click={() => (showModal = false)}
    on:keydown={(e) => {
      if (e.key === 'Escape') showModal = false;
    }}
  >
    <div
      class="bg-white rounded-2xl border border-[#e4e4e4] p-6 w-full max-w-md shadow-2xl"
      on:click|stopPropagation
    >
      <h2 class="text-base font-semibold text-slate-800 mb-4 tracking-wide">แก้ไขข้อมูลส่วนตัว</h2>

      <div class="mb-5">
        <label for="name" class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-2">ชื่อผู้ใช้</label>
        <input
          id="name"
          type="text"
          class="w-full border border-[#e4e4e4] rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
          placeholder="ชื่อผู้ใช้ใหม่ของคุณ"
          bind:value={name}
        />
      </div>

      <div class="flex justify-end gap-3">
        <button
          on:click={() => (showModal = false)}
          class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold tracking-wider uppercase rounded-lg transition-colors"
        >
          ยกเลิก
        </button>
        <button
          class="px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold tracking-wider uppercase rounded-lg transition-colors"
          on:click={() => handleUpdateProfile()}
        >
          บันทึกการเปลี่ยนแปลง
        </button>
      </div>
    </div>
  </div>
{/if}

{#if showPasswordModal}
  <div
    class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
    role="button"
    tabindex="-1"
    on:click={() => {
      showPasswordModal = false;
      oldPassword = "";
      newPassword = "";
      confirmNewPassword = "";
    }}
    on:keydown={(e) => {
      if (e.key === 'Escape') {
        showPasswordModal = false;
        oldPassword = "";
        newPassword = "";
        confirmNewPassword = "";
      }
    }}
  >
    <div
      class="bg-white rounded-2xl border border-[#e4e4e4] p-6 w-full max-w-md shadow-2xl"
      on:click|stopPropagation
    >
      <h2 class="text-base font-semibold text-slate-800 mb-4 tracking-wide">เปลี่ยนรหัสผ่านใหม่</h2>

      <div class="mb-4">
        <label for="old-password" class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-2">รหัสผ่านเดิม</label>
        <input
          id="old-password"
          type="password"
          class="w-full border border-[#e4e4e4] rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
          placeholder="กรอกรหัสผ่านเดิมของคุณ"
          bind:value={oldPassword}
        />
      </div>

      <div class="mb-4">
        <label for="new-password" class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-2">รหัสผ่านใหม่</label>
        <input
          id="new-password"
          type="password"
          class="w-full border border-[#e4e4e4] rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
          placeholder="อย่างน้อย 6 ตัวอักษร"
          bind:value={newPassword}
        />
      </div>

      <div class="mb-6">
        <label for="confirm-new-password" class="block text-[11px] font-semibold tracking-[0.08em] uppercase text-slate-400 mb-2">ยืนยันรหัสผ่านใหม่</label>
        <input
          id="confirm-new-password"
          type="password"
          class="w-full border border-[#e4e4e4] rounded-lg px-3.5 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
          placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
          bind:value={confirmNewPassword}
        />
      </div>

      <div class="flex justify-end gap-3">
        <button
          on:click={() => {
            showPasswordModal = false;
            oldPassword = "";
            newPassword = "";
            confirmNewPassword = "";
          }}
          class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold tracking-wider uppercase rounded-lg transition-colors"
        >
          ยกเลิก
        </button>
        <button
          class="px-5 py-2 bg-violet-600 hover:bg-violet-700 text-white text-[11px] font-bold tracking-wider uppercase rounded-lg transition-colors"
          on:click={() => handleUpdatePassword()}
          disabled={isUpdatingPassword}
        >
          {isUpdatingPassword ? "กำลังบันทึก..." : "บันทึกการเปลี่ยนแปลง"}
        </button>
      </div>
    </div>
  </div>
{/if}


