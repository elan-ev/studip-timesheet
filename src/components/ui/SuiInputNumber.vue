<template>
    <div class="sui-field-group" :class="{ 'sui-field-group--invalid': showError }">
        <label v-if="label" :for="uuid" class="sui-input-label">
            {{ label }}
            <span v-if="isRequired" class="sui-field-required" aria-hidden="true">*</span>
        </label>

        <div class="sui-input-wrapper">
            <div
                class="sui-input-number-root"
                :class="[
                    `sui-input-number-root--${sanitizedButtonLayout}`,
                    { 'sui-input-number-root--disabled': props.disabled }
                ]"
            >
                <button
                    v-if="showButtons && sanitizedButtonLayout === 'horizontal'"
                    type="button"
                    class="sui-input-number-button sui-input-number-decrement-button"
                    aria-label="Wert verringern"
                    :disabled="isDecrementDisabled"
                    @click="stepBy(-1)"
                >
                    <slot name="decrementicon">
                        <SuiIcon shape="remove" class="sui-input-number-icon" />
                    </slot>
                </button>

                <input
                    :id="uuid"
                    ref="inputRef"
                    type="text"
                    :inputmode="inputModeAttr"
                    class="sui-input"
                    :value="displayText"
                    :placeholder="placeholder"
                    :disabled="props.disabled"
                    :aria-disabled="props.disabled ? 'true' : undefined"
                    :aria-invalid="showError ? 'true' : 'false'"
                    :aria-describedby="ariaDescribedBy"
                    v-bind="$attrs"
                    @input="onInput"
                    @blur="onBlur"
                    @keydown="onKeydown"
                />

                <button
                    v-if="showButtons && sanitizedButtonLayout === 'horizontal'"
                    type="button"
                    class="sui-input-number-button sui-input-number-increment-button"
                    aria-label="Wert erhöhen"
                    :disabled="isIncrementDisabled"
                    @click="stepBy(1)"
                >
                    <slot name="incrementicon">
                        <SuiIcon shape="add" class="sui-input-number-icon" />
                    </slot>
                </button>

                <div
                    v-if="showButtons && sanitizedButtonLayout === 'stacked'"
                    class="sui-input-number-button-group"
                >
                    <button
                        type="button"
                        class="sui-input-number-button sui-input-number-increment-button"
                        aria-label="Wert erhöhen"
                        :disabled="isIncrementDisabled"
                        @click="stepBy(1)"
                    >
                        <slot name="incrementicon">
                            <SuiIcon shape="add" class="sui-input-number-icon" />
                        </slot>
                    </button>
                    <button
                        type="button"
                        class="sui-input-number-button sui-input-number-decrement-button"
                        aria-label="Wert verringern"
                        :disabled="isDecrementDisabled"
                        @click="stepBy(-1)"
                    >
                        <slot name="decrementicon">
                            <SuiIcon shape="remove" class="sui-input-number-icon" />
                        </slot>
                    </button>
                </div>
            </div>
        </div>

        <span v-if="showError" :id="`${uuid}-error`" class="sui-input-error-message">
            {{ internalError }}
        </span>
        <span v-else-if="hint !== ''" :id="`${uuid}-hint`" class="sui-input-hint">
            {{ hint }}
        </span>
    </div>
</template>

<script setup>
import { ref, computed, useId, onMounted, onBeforeUnmount, inject, nextTick, watch } from 'vue'
import * as v from 'valibot'
import SuiIcon from './SuiIcon.vue'

defineOptions({
    name: 'SuiInputNumber',
    isSuiFormField: true,
    inheritAttrs: false,
})

const props = defineProps({
    label: { type: String, default: '' },
    placeholder: { type: String, default: '' },
    required: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    hint: { type: String, default: '' },
    rules: { type: [Object, Array], default: () => [] },
    min: { type: Number, default: null },
    max: { type: Number, default: null },
    step: { type: Number, default: 1 },
    mode: { type: String, default: 'decimal' },
    prefix: { type: String, default: '' },
    suffix: { type: String, default: '' },
    currency: { type: String, default: 'EUR' },
    locale: { type: String, default: 'de-DE' },
    format: { type: Boolean, default: true },
    minFractionDigits: { type: Number, default: null },
    showButtons: { type: Boolean, default: false },
    buttonLayout: {
        type: String,
        default: 'stacked',
        validator: (value) => ['stacked', 'horizontal'].includes(value),
    },
})

const model = defineModel({ type: [Number, null], default: null })
const emit = defineEmits(['change'])

const inputRef = ref(null)
const isFocused = ref(false)
const rawText = ref('')
const internalError = ref('')
const wasValidated = ref(false)
const uuid = useId()
const formContext = inject('SuiFormContext', null)

const showError = computed(() => wasValidated.value && Boolean(internalError.value))
const isRequired = computed(() => props.required)

const ariaDescribedBy = computed(() => {
    if (showError.value) return `${uuid}-error`
    if (props.hint !== '') return `${uuid}-hint`
    return undefined
})

const sanitizedButtonLayout = computed(() => {
    return ['stacked', 'horizontal'].includes(props.buttonLayout) ? props.buttonLayout : 'stacked'
})

const inputModeAttr = computed(() => {
    if (props.mode === 'currency' || props.minFractionDigits > 0) return 'decimal'
    const stepStr = String(props.step ?? 1)
    return stepStr.includes('.') || stepStr.includes(',') ? 'decimal' : 'numeric'
})

const getLocaleSeparators = () => {
    const parts = new Intl.NumberFormat(props.locale).formatToParts(1234567.8)
    const group = parts.find((p) => p.type === 'group')?.value ?? '.'
    const decimal = parts.find((p) => p.type === 'decimal')?.value ?? ','
    return { group, decimal }
}

const formatNumber = (value) => {
    if (value === null || value === undefined || Number.isNaN(value)) return ''
    if (!props.format) {
        return `${props.prefix ?? ''}${String(value)}${props.suffix ?? ''}`
    }

    const opts = {
        useGrouping: true,
    }

    if (props.mode === 'currency' && props.currency) {
        opts.style = 'currency'
        opts.currency = props.currency
    }

    if (props.minFractionDigits !== null && props.minFractionDigits !== undefined) {
        opts.minimumFractionDigits = props.minFractionDigits
    }

    let formatted = new Intl.NumberFormat(props.locale, opts).format(value)
    if (props.prefix) formatted = `${props.prefix}${formatted}`
    if (props.suffix) formatted = `${formatted}${props.suffix}`
    return formatted
}

const parseNumber = (text) => {
    if (text == null) return null
    let cleaned = String(text).trim()
    if (cleaned === '') return null

    if (props.prefix) {
        cleaned = cleaned.split(props.prefix).join('')
    }
    if (props.suffix) {
        cleaned = cleaned.split(props.suffix).join('')
    }

    if (props.mode === 'currency' && props.currency) {
        const currencyParts = new Intl.NumberFormat(props.locale, {
            style: 'currency',
            currency: props.currency,
        }).formatToParts(1)
        const symbol = currencyParts.find((p) => p.type === 'currency')?.value
        if (symbol) {
            cleaned = cleaned.split(symbol).join('')
        }
        cleaned = cleaned.replace(new RegExp(props.currency, 'gi'), '')
    }

    cleaned = cleaned.replace(/[\s\u00A0\u202F]/g, '').trim()
    if (!cleaned || cleaned === '-' || cleaned === '+') return null

    const { group, decimal } = getLocaleSeparators()
    const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

    if (group) {
        cleaned = cleaned.replace(new RegExp(escapeRegExp(group), 'g'), '')
    }
    if (decimal && decimal !== '.') {
        cleaned = cleaned.replace(new RegExp(escapeRegExp(decimal), 'g'), '.')
    }

    const num = Number(cleaned)
    return Number.isFinite(num) ? num : null
}

const clampValue = (num) => {
    if (num === null || num === undefined || Number.isNaN(num)) return null
    let result = num
    if (props.min !== null && props.min !== undefined && result < props.min) {
        result = props.min
    }
    if (props.max !== null && props.max !== undefined && result > props.max) {
        result = props.max
    }
    return result
}

const displayText = computed(() => {
    if (isFocused.value) return rawText.value
    return formatNumber(model.value)
})

watch(
    model,
    (nextVal) => {
        if (!isFocused.value) {
            rawText.value = formatNumber(nextVal)
        }
    },
    { immediate: true }
)

const isDecrementDisabled = computed(() => {
    if (props.disabled) return true
    if (props.min === null || props.min === undefined || model.value === null) return false
    return model.value <= props.min
})

const isIncrementDisabled = computed(() => {
    if (props.disabled) return true
    if (props.max === null || props.max === undefined || model.value === null) return false
    return model.value >= props.max
})

const combinedRules = computed(() => {
    const userRules = Array.isArray(props.rules) ? props.rules : [props.rules]
    const generatedRules = []

    if (props.min !== null && props.min !== undefined) {
        generatedRules.push(v.minValue(props.min, `Der Wert darf nicht kleiner als ${props.min} sein.`))
    }
    if (props.max !== null && props.max !== undefined) {
        generatedRules.push(v.maxValue(props.max, `Der Wert darf nicht größer als ${props.max} sein.`))
    }

    return [...generatedRules, ...userRules].filter(Boolean)
})

const validateField = () => {
    internalError.value = ''

    const isEmpty =
        model.value === undefined ||
        model.value === null ||
        String(model.value).trim() === ''

    if (isEmpty) {
        if (props.required) {
            internalError.value = 'Dieses Feld darf nicht leer sein.'
            return false
        }
        return true
    }

    try {
        for (const rule of combinedRules.value) {
            v.parse(v.pipe(v.number('Bitte gib eine gültige Zahl ein.'), rule), model.value)
        }
        return true
    } catch (error) {
        if (error instanceof v.ValiError) {
            internalError.value = error.issues[0].message
        }
        return false
    }
}

const reset = () => {
    internalError.value = ''
}

const clearErrorOnInput = () => {
    nextTick(() => {
        if (wasValidated.value && validateField()) {
            reset()
        }
    })
}

const commitNumericValue = (nextVal, shouldEmitChange = true) => {
    const previous = model.value
    model.value = nextVal
    if (shouldEmitChange && previous !== nextVal) {
        emit('change', { value: nextVal })
    }
    clearErrorOnInput()
}

const onInput = (event) => {
    if (props.disabled) return
    isFocused.value = true
    rawText.value = event.target.value
    const parsed = parseNumber(event.target.value)
    if (parsed !== null) {
        commitNumericValue(parsed, false)
    } else if (event.target.value.trim() === '') {
        commitNumericValue(null, false)
    }
}

const onBlur = () => {
    isFocused.value = false
    if (props.disabled) return
    const parsed = parseNumber(rawText.value)
    const clamped = parsed === null ? null : clampValue(parsed)
    commitNumericValue(clamped, true)
    rawText.value = formatNumber(clamped)
}

const stepBy = (direction) => {
    if (props.disabled) return
    const stepAmount = props.step ?? 1
    const base = model.value ?? (props.min !== null && props.min !== undefined ? props.min : 0)
    const rawNext = base + direction * stepAmount
    const precision = Math.max(
        (String(stepAmount).split('.')[1] || '').length,
        (String(base).split('.')[1] || '').length,
        props.minFractionDigits || 0
    )
    const rounded = precision > 0 ? Number(rawNext.toFixed(precision)) : rawNext
    const clamped = clampValue(rounded)
    commitNumericValue(clamped, true)
    rawText.value = formatNumber(clamped)
}

const onKeydown = (event) => {
    if (props.disabled) return
    if (event.key === 'ArrowUp') {
        event.preventDefault()
        stepBy(1)
    } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        stepBy(-1)
    }
}

const formInterface = {
    label: props.label,
    validate: () => {
        wasValidated.value = true
        return validateField()
    },
    getError: () => internalError.value,
    focus: () => {
        if (!props.disabled) {
            inputRef.value?.focus()
        }
    },
    reset,
}

onMounted(() => {
    formContext?.registerField(formInterface)
})
onBeforeUnmount(() => {
    formContext?.unregisterField(formInterface)
})
</script>

<style lang="scss">
.sui-input-wrapper {
    --sui-input-number-stepper-size: 40px;
    --sui-input-number-icon-size: var(--comp-form-text-size-default);

    --sui-input-number-bg: var(--comp-form-color-bg-field);
    --sui-input-number-color: var(--comp-form-color-text-default);
    --sui-input-number-subtle-color: var(--comp-form-color-text-subtle);
    --sui-input-number-accent-color: var(--comp-form-color-text-header);
    --sui-input-number-hover-bg: var(--comp-form-color-bg-option-hover);
    --sui-input-number-disabled-bg: var(--comp-form-color-bg-disabled);
    --sui-input-number-disabled-color: var(--comp-form-color-text-disabled);
    --sui-input-number-disabled-border-color: var(--comp-form-color-border-disabled);
    --sui-input-number-border-width: var(--comp-form-border-width-default);
    --sui-input-number-border-style: var(--comp-form-border-style-default);
    --sui-input-number-border-color: var(--comp-form-color-border-default);
    --sui-input-number-focus-border-color: var(--comp-form-color-border-focus);
    --sui-input-number-error-border-color: var(--comp-form-color-border-error);
    --sui-input-number-error-bg: var(--comp-form-color-bg-error);
    --sui-input-number-radius: var(--comp-form-border-radius-field);
    --sui-input-number-control-radius: var(--comp-form-border-radius-control);
    --sui-input-number-padding-block: var(--comp-form-spacing-option-v);
    --sui-input-number-padding-inline: var(--comp-form-spacing-field-padding-h);
    --sui-input-number-transition: var(--comp-form-motion-effect);

    .sui-field-group.sui-field-group--invalid & {
        .sui-input {
            border-color: var(--sui-input-number-error-border-color);
            background-color: var(--sui-input-number-error-bg);
        }

        .sui-input-number-root--horizontal {
            .sui-input-number-decrement-button {
                border-color: var(--sui-input-number-error-border-color);
                border-right-color: transparent;
            }

            .sui-input-number-increment-button {
                border-color: var(--sui-input-number-error-border-color);
                border-left-color: transparent;
            }
        }

        .sui-input-number-root--stacked {
            .sui-input-number-button-group {
                border-color: var(--sui-input-number-error-border-color);
            }

            .sui-input-number-increment-button {
                border-bottom: var(--sui-input-number-border-width) var(--sui-input-number-border-style) var(--sui-input-number-error-border-color);
            }
        }
    }

    .sui-input-number-root {
        position: relative;
        display: flex;
        width: 100%;
    }

    .sui-input-number-root--disabled {
        cursor: not-allowed;

        .sui-input {
            background-color: var(--sui-input-number-disabled-bg);
            color: var(--sui-input-number-disabled-color);
            border-color: var(--sui-input-number-disabled-border-color);
            cursor: not-allowed;
        }

        .sui-input-number-button-group {
            border-left-color: var(--sui-input-number-disabled-border-color);
        }

        .sui-input-number-button {
            background: var(--sui-input-number-disabled-bg);
            color: var(--sui-input-number-disabled-color);
        }

        .sui-input-number-root--horizontal &,
        &.sui-input-number-root--horizontal {
            .sui-input-number-decrement-button,
            .sui-input-number-increment-button {
                border-color: var(--sui-input-number-disabled-border-color);
            }
        }
    }

    .sui-input-number-root--horizontal {
        display: flex;
        align-items: stretch;
        width: 100%;

        .sui-input-number-decrement-button {
            order: 1;
            border: var(--sui-input-number-border-width) var(--sui-input-number-border-style) var(--sui-input-number-border-color);
            border-right: none;
            border-top-left-radius: var(--sui-input-number-radius);
            border-bottom-left-radius: var(--sui-input-number-radius);
            max-width: var(--sui-input-number-stepper-size);
            min-width: var(--sui-input-number-stepper-size);
            padding: 0;
        }

        .sui-input {
            order: 2;
            flex: 1;
            border-radius: 0;
            padding-right: var(--sui-input-number-padding-inline);

            &:focus {
                position: relative;
                z-index: 1;
            }
        }

        .sui-input-number-increment-button {
            order: 3;
            border: var(--sui-input-number-border-width) var(--sui-input-number-border-style) var(--sui-input-number-border-color);
            border-left: none;
            border-top-right-radius: var(--sui-input-number-radius);
            border-bottom-right-radius: var(--sui-input-number-radius);
            max-width: var(--sui-input-number-stepper-size);
            min-width: var(--sui-input-number-stepper-size);
            padding: 0;
        }

        .sui-input-number-button-group {
            display: none;
        }
    }

    .sui-input-number-root--stacked {
        .sui-input {
            padding-right: var(--sui-input-number-stepper-size);
        }

        .sui-input-number-button-group {
            display: flex;
        }
    }

    .sui-input {
        width: 100%;
        padding: var(--sui-input-number-padding-block) var(--sui-input-number-padding-inline);
        padding-right: 32px;
        color: var(--sui-input-number-color);
        background-color: var(--sui-input-number-bg);
        border: var(--sui-input-number-border-width) var(--sui-input-number-border-style) var(--sui-input-number-border-color);
        border-radius: var(--sui-input-number-radius);

        &:focus {
            outline: none;
            border-color: var(--sui-input-number-focus-border-color);
        }
    }

    .sui-input-number-button-group {
        position: absolute;
        right: var(--sui-input-number-border-width);
        top: var(--sui-input-number-border-width);
        bottom: var(--sui-input-number-border-width);
        display: flex;
        flex-direction: column;
        width: 28px;
        border-left: var(--sui-input-number-border-width) var(--sui-input-number-border-style) var(--sui-input-number-border-color);
        border-top-right-radius: var(--sui-input-number-control-radius);
        border-bottom-right-radius: var(--sui-input-number-control-radius);
        overflow: hidden;
    }

    .sui-input-number-button {
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 1;
        background: var(--sui-input-number-bg);
        border: none;
        padding: 0;
        cursor: pointer;
        color: var(--sui-input-number-subtle-color);
        transition: background-color var(--sui-input-number-transition), color var(--sui-input-number-transition);

        &:hover:not(:disabled) {
            background: var(--sui-input-number-hover-bg);
            color: var(--sui-input-number-accent-color);
        }

        &:disabled {
            opacity: 0.45;
            cursor: not-allowed;
        }

        &:focus {
            outline: none;
        }

        &.sui-input-number-increment-button {
            border-bottom: var(--sui-input-number-border-width) var(--sui-input-number-border-style) var(--sui-input-number-border-color);
        }
    }

    .sui-input-number-icon {
        width: var(--sui-input-number-icon-size);
        height: var(--sui-input-number-icon-size);
    }
}
</style>

