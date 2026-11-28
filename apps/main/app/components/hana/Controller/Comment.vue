<script lang="ts" setup>
const scrollToComments = () => {
  const commentsElement = document.querySelector('#comments');
  if (commentsElement) {
    commentsElement.scrollIntoView({ behavior: 'smooth' });
  }
};
</script>

<template>
  <div class="hana-card relative">
    <HanaTooltip content="滚到评论" position="left" animation="slide">
      <button
        type="button"
        aria-label="滚到评论"
        class="hana-button size-10 items-center justify-center"
        @click="scrollToComments"
      >
        <svg
          class="absolute"
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
          <path d="M8 12h.01" />
          <path d="M12 12h.01" />
          <path d="M16 12h.01" />
        </svg>
      </button>
    </HanaTooltip>
  </div>
</template>
