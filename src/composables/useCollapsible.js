import { onBeforeUnmount, watch } from 'vue'
import { useMotion } from './useMotion'

/**
 * Steuert das Ein- und Ausklappen eines Elements über die Web Animations API
 * auf Basis der --sys-motion-* Design Tokens.
 *
 * @param {Object} options
 * @param {import('vue').Ref<HTMLElement | null>} options.targetRef
 * @param {import('vue').Ref<boolean>} options.collapsed
 * @param {'fast' | 'default' | 'slow'} [options.speed='default']
 * @param {'entrance' | 'standard'} [options.openGroup='entrance']
 * @param {string} [options.enterToken='--sui-panel-motion-enter']
 * @param {string} [options.exitToken='--sui-panel-motion-exit']
 */
export function useCollapsible({
    targetRef,
    collapsed,
    speed = 'default',
    openGroup = 'entrance',
    enterToken = '--sui-panel-motion-enter',
    exitToken = '--sui-panel-motion-exit',
}) {
    const { prefersReducedMotion, resolveMotionConfig, runAnimation } = useMotion()

    let activeController = null
    let isInitialized = false

    const stopActiveAnimation = () => {
        if (activeController) {
            activeController.cancel()
            activeController = null
        }
    }

    const readMotionConfig = (element, isOpening) => {
        const tokenCandidates = isOpening
            ? [enterToken, `--sys-motion-spatial-${openGroup}-${speed}`]
            : [exitToken, `--sys-motion-spatial-exit-${speed}`]

        const fallback = isOpening
            ? { durationMs: 500, easing: 'cubic-bezier(0.22, 1.1, 0.22, 1)' }
            : { durationMs: 300, easing: 'cubic-bezier(0.4, 0, 1, 1)' }

        return resolveMotionConfig(element, tokenCandidates, fallback)
    }

    const setExpandedImmediate = (element) => {
        stopActiveAnimation()
        element.hidden = false
        element.style.height = 'auto'
        element.style.opacity = '1'
        element.style.overflow = ''
    }

    const setCollapsedImmediate = (element) => {
        stopActiveAnimation()
        element.style.height = '0px'
        element.style.opacity = '0'
        element.style.overflow = 'hidden'
        element.hidden = true
    }

    const animateOpen = (element) => {
        stopActiveAnimation()

        if (prefersReducedMotion(element)) {
            setExpandedImmediate(element)
            return
        }

        const { durationMs, easing } = readMotionConfig(element, true)
        const wasHidden = element.hidden || element.style.height === '0px'
        const currentHeight = wasHidden ? 0 : element.getBoundingClientRect().height
        const currentOpacity = wasHidden ? 0 : Number.parseFloat(getComputedStyle(element).opacity) || 0

        element.hidden = false
        element.style.overflow = 'hidden'
        element.style.height = 'auto'
        element.style.opacity = `${currentOpacity}`

        const targetHeight = element.scrollHeight
        element.style.height = `${currentHeight}px`
        void element.offsetHeight

        const controller = runAnimation(
            element,
            [
                { height: `${currentHeight}px`, opacity: currentOpacity },
                { height: `${targetHeight}px`, opacity: 1 },
            ],
            { durationMs, easing },
            () => {
                activeController = null
                setExpandedImmediate(element)
            }
        )

        activeController = controller
    }

    const animateClose = (element) => {
        stopActiveAnimation()

        if (prefersReducedMotion(element) || element.hidden) {
            setCollapsedImmediate(element)
            return
        }

        const { durationMs, easing } = readMotionConfig(element, false)
        const startHeight = element.getBoundingClientRect().height
        const parsedOpacity = Number.parseFloat(getComputedStyle(element).opacity)
        const startOpacity = Number.isNaN(parsedOpacity) ? 1 : parsedOpacity

        if (startHeight <= 0) {
            setCollapsedImmediate(element)
            return
        }

        element.style.overflow = 'hidden'
        element.style.height = `${startHeight}px`
        element.style.opacity = `${startOpacity}`
        void element.offsetHeight

        const controller = runAnimation(
            element,
            [
                { height: `${startHeight}px`, opacity: startOpacity },
                { height: '0px', opacity: 0 },
            ],
            { durationMs, easing },
            () => {
                activeController = null
                setCollapsedImmediate(element)
            }
        )

        activeController = controller
    }

    watch(
        [targetRef, collapsed],
        ([element, isCollapsed]) => {
            if (!element) {
                return
            }

            if (!isInitialized) {
                isInitialized = true
                if (isCollapsed) {
                    setCollapsedImmediate(element)
                } else {
                    setExpandedImmediate(element)
                }
                return
            }

            if (isCollapsed) {
                animateClose(element)
            } else {
                animateOpen(element)
            }
        },
        { immediate: true, flush: 'post' }
    )

    onBeforeUnmount(() => {
        stopActiveAnimation()
    })
}