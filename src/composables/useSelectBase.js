import { ref, computed, useId, inject, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useOverlay } from './index'

export function useSelectBase(props, model, emit, options = {}) {
    const {
        isEmpty,
        emptyErrorMessage = 'Dieses Feld darf nicht leer sein.',
        getInitialActiveIndex = (filtered) => (filtered.length > 0 ? 0 : -1),
        onOpenFocus = null,
    } = options

    const uuid = useId()
    const listboxId = `${uuid}-listbox`

    const wrapperRef = ref(null)
    const triggerRef = ref(null)
    const floatingRef = ref(null)
    const filterInputRef = ref(null)
    const listRef = ref(null)

    const isOpen = ref(false)
    const searchQuery = ref('')
    const activeIndex = ref(-1)
    const internalError = ref('')
    const wasValidated = ref(false)

    const showError = computed(() => wasValidated.value && Boolean(internalError.value))

    const ariaDescribedBy = computed(() => {
        if (showError.value) return `${uuid}-error`
        if (props.hint !== '') return `${uuid}-hint`
        return undefined
    })

    const { floatingStyles } = useOverlay(
        wrapperRef,
        floatingRef,
        isOpen,
        'bottom-start',
        () => close(false),
        null,
        null,
        { offsetDistance: 2, withArrow: false, matchWidth: true }
    )

    const getLabel = (option) => {
        if (option == null) return ''
        if (typeof props.optionLabel === 'function') return props.optionLabel(option)
        if (typeof props.optionLabel === 'string' && typeof option === 'object') {
            return option[props.optionLabel] ?? ''
        }
        return String(option)
    }

    const getValue = (option) => {
        if (option == null) return null
        if (typeof props.optionValue === 'function') return props.optionValue(option)
        if (typeof props.optionValue === 'string' && typeof option === 'object') {
            return option[props.optionValue]
        }
        return option
    }

    const filteredOptions = computed(() => {
        const query = searchQuery.value.trim().toLowerCase()
        if (!props.filter || !query) return props.options
        return props.options.filter((option) => getLabel(option).toLowerCase().includes(query))
    })

    const activeOptionId = computed(() => {
        if (!isOpen.value || activeIndex.value < 0 || activeIndex.value >= filteredOptions.value.length) {
            return undefined
        }
        return `${uuid}-opt-${activeIndex.value}`
    })

    watch(searchQuery, () => {
        activeIndex.value = filteredOptions.value.length > 0 ? 0 : -1
    })

    const scrollActiveIntoView = async () => {
        await nextTick()
        if (activeIndex.value < 0 || !listRef.value) return
        const item = listRef.value.querySelector(`#${uuid}-opt-${activeIndex.value}`)
        item?.scrollIntoView({ block: 'nearest' })
    }

    const moveActiveIndex = async (delta) => {
        const maxIndex = filteredOptions.value.length - 1
        if (maxIndex < 0) return
        if (activeIndex.value < 0) {
            activeIndex.value = delta > 0 ? 0 : maxIndex
        } else {
            activeIndex.value =
                (activeIndex.value + delta + filteredOptions.value.length) % filteredOptions.value.length
        }
        await scrollActiveIntoView()
    }

    const open = async () => {
        if (props.disabled || isOpen.value) return
        isOpen.value = true
        emit('open')

        activeIndex.value = getInitialActiveIndex(filteredOptions.value)
        await nextTick()

        if (onOpenFocus) {
            onOpenFocus({ filterInputRef, listRef, triggerRef })
        } else if (props.filter && filterInputRef.value) {
            filterInputRef.value.focus()
        }

        await scrollActiveIntoView()
    }

    const close = async (restoreFocus = false) => {
        if (!isOpen.value) return
        isOpen.value = false
        searchQuery.value = ''
        activeIndex.value = -1
        emit('close')

        if (restoreFocus) {
            await nextTick()
            triggerRef.value?.focus()
        }
    }

    const toggle = () => {
        if (isOpen.value) {
            close(false)
        } else {
            open()
        }
    }

    const clearErrorIfValidated = () => {
        if (wasValidated.value) {
            internalError.value = ''
        }
    }

    const validateField = () => {
        internalError.value = ''
        if (props.required && isEmpty(model.value)) {
            internalError.value = emptyErrorMessage
            return false
        }
        return true
    }

    const formContext = inject('SuiFormContext', null)

    const formInterface = {
        label: props.label,
        validate: () => {
            wasValidated.value = true
            return validateField()
        },
        getError: () => internalError.value,
        focus: () => triggerRef.value?.focus(),
        reset: () => {
            internalError.value = ''
        },
    }

    onMounted(() => formContext?.registerField(formInterface))
    onBeforeUnmount(() => formContext?.unregisterField(formInterface))

    return {
        uuid,
        listboxId,
        wrapperRef,
        triggerRef,
        floatingRef,
        filterInputRef,
        listRef,
        isOpen,
        searchQuery,
        activeIndex,
        internalError,
        showError,
        ariaDescribedBy,
        floatingStyles,
        getLabel,
        getValue,
        filteredOptions,
        activeOptionId,
        scrollActiveIntoView,
        moveActiveIndex,
        open,
        close,
        toggle,
        clearErrorIfValidated,
    }
}