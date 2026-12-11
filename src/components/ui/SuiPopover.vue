<template>
    <div ref="wrapperRef" class="sui-popover" @keydown.escape="close">
        <div class="sui-popover--anchor" :aria-controls="isOpen ? popoverId : undefined">
            <slot name="anchor" :is-open="isOpen" :toggle="toggle" />
        </div>

        <Transition name="sui-popover-fade">
            <Teleport v-if="isOpen" :to="appendTo">
                <div :id="popoverId" ref="floatingRef" role="dialog" aria-modal="false" :aria-label="ariaLabel"
                    class="sui-popover--floating" :class="[`sui-popover--${currentPlacement}`, { 'hide': !withArrow }]"
                    :style="floatingStyles">
                    <div ref="arrowRef" v-if="withArrow" class="sui-popover--arrow"
                        :class="[`sui-popover--arrow-${arrowSide}`]" :style="arrowStyles"></div>
                    <FocusTrap :active="false" ref="focusTrapRef">
                        <div class="sui-popover--content" :class="{ 'sui-popover--unstyled': unstyled }" tabindex="-1">
                            <slot :close="close" />
                        </div>
                    </FocusTrap>
                </div>
            </Teleport>
        </Transition>
    </div>
</template>

<script setup>
import { ref, nextTick, useTemplateRef, onUnmounted, useId } from 'vue'
import { FocusTrap } from 'focus-trap-vue'
import { useOverlay, OVERLAY_PLACEMENTS, FOCUS_SELECTORS } from './../../composables/'

const props = defineProps({
    placement: {
        type: String,
        default: 'bottom-start',
        validator: (value) => OVERLAY_PLACEMENTS.includes(value),
    },
    withArrow: {
        type: Boolean,
        default: true,
    },
    unstyled: {
        type: Boolean,
        default: false
    },
    appendTo: {
        type: String,
        default: 'body',
    },
    popoverId: {
        type: String,
        default: () => `sui-tooltip-${useId()}`,
    },
    ariaLabel: {
        type: String,
        default: 'StudIP Popover',
    },
    withFocusTrap: {
        type: Boolean,
        default: true,
    },
    focusTargetId: {
        type: String,
        default: null,
    }
})

const emit = defineEmits(['update:modelValue', 'open', 'close'])

const focusTrapRef = useTemplateRef('focusTrapRef')
const wrapperRef = useTemplateRef('wrapperRef')
const floatingRef = useTemplateRef('floatingRef')
const arrowRef = useTemplateRef('arrowRef')
const isOpen = ref(false)
let focusTimer = null

const open = () => {
    if (!isOpen.value) {
        isOpen.value = true
        emit('update:modelValue', true)
        emit('open')
    }

    nextTick(() => {
        if (props.withFocusTrap) {
            clearTimeout(focusTimer)
            focusTimer = setTimeout(() => {
                focusTrapRef.value?.activate()
            }, 200)
        }
        if (floatingRef.value) {
            const targetFocusable = props.focusTargetId ? floatingRef.value.querySelector(`#${props.focusTargetId}`) : null;
            if (targetFocusable) {
                targetFocusable.focus()
                return
            }

            const defaultFocusable = floatingRef.value.querySelector(FOCUS_SELECTORS)
            if (defaultFocusable) {
                defaultFocusable.focus()
                return
            }
        }
    })
}

const close = () => {
    clearTimeout(focusTimer)

    if (isOpen.value) {
        isOpen.value = false
        emit('update:modelValue', false)
        emit('close')
    }

    if (props.withFocusTrap) {
        focusTrapRef.value?.deactivate()
    }
}

const toggle = () => {
    if (isOpen.value) close()
    else open()
}

onUnmounted(() => {
    clearTimeout(focusTimer)
})

const { floatingStyles, arrowStyles, arrowSide, placement: currentPlacement } = useOverlay(
    wrapperRef,
    floatingRef,
    isOpen,
    props.placement,
    close,
    arrowRef
)

defineExpose({
    open,
    close,
    toggle,
    isOpen,
})
</script>

<style lang="scss">
$sui-fade-transition: opacity 0.2s ease-in-out;

.sui-popover {
    display: inline-block;
    position: relative;

    .sui-popover--anchor {
        display: inline-flex;
        cursor: pointer;
    }
}

.sui-popover--floating {
    --sui-popover-bg-color: var(--comp-overlay-background-color-default);
    --sui-popover-text-color: var(--comp-overlay-text-color-default);
    --sui-popover-border: var(--comp-overlay-border-width-default) var(--comp-overlay-border-style-default) var(--comp-overlay-border-color-default);
    --sui-popover-border-radius: 0;
    --sui-popover-padding: 0;
    --sui-popover-shadow-color: var(--comp-overlay-shadow-color);
    --sui-popover-shadow-offset-x: var(--comp-overlay-shadow-offset-x);
    --sui-popover-shadow-offset-y: var(--comp-overlay-shadow-offset-y);
    --sui-popover-shadow-blur-radius: 0;
    --sui-popover-shadow: var(--sui-popover-shadow-offset-x) var(--sui-popover-shadow-offset-y) var(--sui-popover-shadow-blur-radius) var(--sui-popover-shadow-color);
    z-index: 3001;

    .sui-popover--arrow {
        position: absolute;
        width: 10px;
        height: 10px;
        border: none;
        background-color: var(--sui-popover-bg-color);
        transform: rotate(45deg);

        &.sui-popover--arrow-left {
            border-bottom: var(--sui-popover-border);
            border-left: var(--sui-popover-border);
        }

        &.sui-popover--arrow-right {
            border-top: var(--sui-popover-border);
            border-right: var(--sui-popover-border);
        }

        &.sui-popover--arrow-top {
            border-top: var(--sui-popover-border);
            border-left: var(--sui-popover-border);
        }

        &.sui-popover--arrow-bottom {
            border-bottom: var(--sui-popover-border);
            border-right: var(--sui-popover-border);
        }
    }

    .sui-popover--content {
        background-color: var(--sui-popover-bg-color);
        color: var(--sui-popover-text-color);
        border: var(--sui-popover-border);
        border-radius: var(--sui-popover-border-radius);
        padding: var(--sui-popover-padding);
        box-shadow: var(--sui-popover-shadow);
        box-sizing: border-box;
        width: 100%;

        &.sui-popover--unstyled {
            background-color: transparent;
            border: none;
            border-radius: 0;
            padding: 0;
            box-shadow: none;
            min-width: unset;
            max-width: unset;
        }
    }
}

.sui-popover-fade-enter-active,
.sui-popover-fade-leave-active {
    transition: $sui-fade-transition;
}

.sui-popover-fade-enter-from,
.sui-popover-fade-leave-to {
    opacity: 0;
}
</style>
