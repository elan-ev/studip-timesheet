/**
 * Zerlegt einen CSS-Motion-Token wie "0.5s cubic-bezier(0.22, 1.1, 0.22, 1)"
 * in Dauer in Millisekunden und Easing-Funktion.
 *
 * @param {string} rawValue
 * @param {{ durationMs: number, easing: string }} fallback
 * @returns {{ durationMs: number, easing: string }}
 */
export function parseMotionShorthand(rawValue, fallback) {
    const trimmed = (rawValue || '').trim()
    if (!trimmed) {
        return fallback
    }

    const match = trimmed.match(/^([\d.]+)(ms|s)\s+(.+)$/i)
    if (!match) {
        return fallback
    }

    const value = Number.parseFloat(match[1])
    const unit = match[2].toLowerCase()
    const easing = match[3].trim()
    const durationMs = Number.isFinite(value) ? (unit === 's' ? value * 1000 : value) : fallback.durationMs

    return { durationMs, easing }
}

/**
 * Stellt zentrale Werkzeuge für Motion-Tokens, Reduced-Motion-Prüfung
 * und Web-Animations-API-Steuerung bereit.
 */
export function useMotion() {
    /**
     * Prüft sowohl die lokale .sui-reduced-motion Klasse als auch die System-Einstellung.
     *
     * @param {HTMLElement | null | undefined} element
     * @returns {boolean}
     */
    const prefersReducedMotion = (element) => {
        if (element && element.closest('.sui-reduced-motion') !== null) {
            return true
        }
        if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
            return window.matchMedia('(prefers-reduced-motion: reduce)').matches
        }
        return false
    }

    /**
     * Liest den ersten gesetzten CSS-Custom-Property-Token aus einer Prioritätsliste
     * und liefert Dauer in Millisekunden sowie Easing.
     *
     * @param {HTMLElement | null | undefined} element
     * @param {string[]} tokenNames
     * @param {{ durationMs: number, easing: string }} fallback
     * @returns {{ durationMs: number, easing: string }}
     */
    const resolveMotionConfig = (element, tokenNames, fallback) => {
        if (!element) {
            return fallback
        }

        const styles = getComputedStyle(element)
        const names = Array.isArray(tokenNames) ? tokenNames : [tokenNames]

        for (const tokenName of names) {
            if (!tokenName) {
                continue
            }
            const rawValue = styles.getPropertyValue(tokenName).trim()
            if (rawValue) {
                return parseMotionShorthand(rawValue, fallback)
            }
        }

        return fallback
    }

    /**
     * Startet eine WAAPI-Animation auf einem Element und liefert eine Steuerung
     * zum Abbrechen sowie zum Abwarten des Abschlusses.
     *
     * @param {HTMLElement} element
     * @param {Keyframe[] | PropertyIndexedKeyframes} keyframes
     * @param {{ durationMs: number, easing: string, fill?: FillMode }} timing
     * @param {() => void} [onComplete]
     * @returns {{ animation: Animation, cancel: () => void, finished: Promise<void> }}
     */
    const runAnimation = (element, keyframes, { durationMs, easing, fill = 'forwards' }, onComplete) => {
        let settled = false
        let resolveFinished
        const finished = new Promise((resolve) => {
            resolveFinished = resolve
        })

        const animation = element.animate(keyframes, {
            duration: durationMs,
            easing,
            fill,
        })

        const finalize = (invokeCallback) => {
            if (settled) {
                return
            }
            settled = true
            animation.onfinish = null
            animation.oncancel = null
            if (invokeCallback && typeof onComplete === 'function') {
                onComplete()
            }
            resolveFinished()
        }

        animation.onfinish = () => {
            finalize(true)
        }

        animation.oncancel = () => {
            finalize(false)
        }

        const cancel = () => {
            if (settled) {
                return
            }
            settled = true
            animation.onfinish = null
            animation.oncancel = null
            animation.cancel()
            resolveFinished()
        }

        return {
            animation,
            cancel,
            finished,
        }
    }

    return {
        parseMotionShorthand,
        prefersReducedMotion,
        resolveMotionConfig,
        runAnimation,
    }
}