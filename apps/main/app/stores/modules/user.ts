import type { Principal } from '@grey-flowers/contracts';

export const useUserInfoStore = defineStore('userInfo', () => {
  const loginWindowVisible = ref(false);
  const registerWindowVisible = ref(false);

  const userInfo = ref<Principal>();
  const loggedIn = computed(() => !!userInfo.value);

  const toggleLoginWindow = (status?: boolean) => {
    loginWindowVisible.value = status ?? !loginWindowVisible.value;
  };

  const toggleRegisterWindow = (status?: boolean) => {
    registerWindowVisible.value = status ?? !registerWindowVisible.value;
  };

  const setUserInfo = (info: Principal) => {
    userInfo.value = info;
  };

  const logout = () => {
    userInfo.value = undefined;
  };

  return {
    loginWindowVisible,
    registerWindowVisible,
    userInfo,
    loggedIn,
    toggleLoginWindow,
    toggleRegisterWindow,
    setUserInfo,
    logout,
  };
});
