<template>
    <div class="sui-field-group" :class="{ 'sui-field-group--invalid': showError }" @keydown.escape.stop="close(true)">
        <label :id="`${uuid}-label`" :for="uuid" class="sui-input-label">
            {{ label }}
            <span v-if="required" class="sui-field-required" aria-hidden="true">*</span>
        </label>

        <div ref="wrapperRef" class="sui-input-wrapper">
            <div :id="uuid" ref="triggerRef" role="combobox" class="sui-picker sui-multiselect" :class="{
                'sui-picker--open': isOpen,
                'sui-picker--disabled': disabled,
                'sui-multiselect--open': isOpen,
                'sui-multiselect--disabled': disabled,
            }" :tabindex="disabled ? -1 : 0" :aria-labelledby="`${uuid}-label`"
                :aria-expanded="isOpen ? 'true' : 'false'" aria-haspopup="listbox" :aria-multiselectable="'true'"
                :aria-controls="listboxId" :aria-activedescendant="activeOptionId"
                :aria-disabled="disabled ? 'true' : 'false'" :aria-invalid="showError ? 'true' : 'false'"
                :aria-describedby="ariaDescribedBy" v-bind="$attrs" @click="toggle" @keydown="onTriggerKeydown">
                <div class="sui-multiselect-display-container">
                    <div class="sui-multiselect-display" :class="{ 'is-placeholder': selectedOptions.length === 0 }">
                        <slot name="value" :values="selectedOptions" :placeholder="placeholder">
                            <template v-if="selectedOptions.length > 0">
                                <SuiChip v-for="(item, idx) in selectedOptions" :key="idx" :label="getLabel(item)"
                                    :removable="!disabled" :disabled="disabled" @click.stop
                                    @remove="toggleOption(item, idx)" />
                            </template>
                            <span v-else>{{ placeholder }}</span>
                        </slot>
                    </div>
                </div>

                <span class="sui-picker-dropdown sui-multiselect-dropdown" aria-hidden="true">
                    <slot name="dropdownicon" :is-open="isOpen">
                        <SuiIcon shape="arr_1down" size="10" />
                    </slot>
                </span>
            </div>
        </div>

        <span v-if="showError" :id="`${uuid}-error`" class="sui-input-error-message">
            {{ internalError }}
        </span>
        <span v-else-if="hint !== ''" :id="`${uuid}-hint`" class="sui-input-hint">
            {{ hint }}
        </span>

        <Teleport to="body">
            <div v-if="isOpen" ref="floatingRef" class="sui-picker-overlay sui-multiselect-overlay"
                :style="floatingStyles">
                <FocusTrap :active="isOpen" :focus-trap-options="focusTrapOptions">
                    <div class="sui-multiselect-trap-content" @keydown="onOverlayKeydown">
                        <div v-if="filter || showToggleAll" class="sui-picker-filter-box sui-multiselect-header"
                            @click.stop>
                            <button v-if="showToggleAll" ref="toggleAllButtonRef" type="button"
                                class="sui-multiselect-toggle-all"
                                :aria-pressed="allFilteredSelected ? 'true' : 'false'"
                                :aria-label="allFilteredSelected ? 'Alle Einträge abwählen' : 'Alle Einträge auswählen'"
                                @click="toggleAllFiltered">
                                <span class="sui-multiselect-checkbox-box"
                                    :class="{ 'is-checked': allFilteredSelected }" aria-hidden="true">
                                    <SuiIcon v-if="allFilteredSelected" shape="accept" size="10" />
                                </span>
                            </button>

                            <div v-if="filter" class="sui-multiselect-filter-wrapper">
                                <input ref="filterInputRef" v-model="searchQuery" type="text"
                                    class="sui-picker-filter-field sui-multiselect-filter-field"
                                    :placeholder="filterPlaceholder" :aria-label="filterPlaceholder"
                                    @keydown="onFilterKeydown" />
                            </div>
                        </div>

                        <ul :id="listboxId" ref="listRef" role="listbox" tabindex="0" aria-multiselectable="true"
                            class="sui-picker-list sui-multiselect-list" :aria-labelledby="`${uuid}-label`"
                            :aria-activedescendant="activeOptionId" @focus="onListFocus" @keydown="onListKeydown">
                            <li v-for="(option, index) in filteredOptions" :key="index" :id="`${uuid}-opt-${index}`"
                                role="option" class="sui-picker-option sui-multiselect-option" :class="{
                                    'sui-picker-option--selected': isSelected(option),
                                    'sui-picker-option--focused': activeIndex === index,
                                    'sui-multiselect-option--selected': isSelected(option),
                                    'sui-multiselect-option--focused': activeIndex === index,
                                }" :aria-selected="isSelected(option) ? 'true' : 'false'"
                                @click.stop="toggleOption(option, index)" @mousemove="activeIndex = index">
                                <span class="sui-multiselect-checkbox-box" :class="{ 'is-checked': isSelected(option) }"
                                    aria-hidden="true">
                                    <SuiIcon v-if="isSelected(option)" shape="accept" size="10" />
                                </span>

                                <slot name="option" :option="option" :index="index" :selected="isSelected(option)">
                                    <span>{{ getLabel(option) }}</span>
                                </slot>
                            </li>

                            <li v-if="filteredOptions.length === 0" class="sui-picker-empty sui-multiselect-empty">
                                <slot name="empty" :query="searchQuery">
                                    {{ emptyMessage }}
                                </slot>
                            </li>
                        </ul>

                        <div v-if="$slots.footer" class="sui-picker-footer sui-multiselect-footer" @click.stop>
                            <slot name="footer" :close="() => close(true)" />
                        </div>
                    </div>
                </FocusTrap>
            </div>
        </Teleport>
    </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { FocusTrap } from 'focus-trap-vue'
import SuiIcon from './SuiIcon.vue'
import SuiChip from './SuiChip.vue'
import { useSelectBase } from './../../composables'

defineOptions({
    name: 'SuiMultiSelect',
    isSuiFormField: true,
    inheritAttrs: false,
})

const props = defineProps({
    label: { type: String, required: true },
    options: { type: Array, default: () => [] },
    optionLabel: { type: [String, Function], default: 'label' },
    optionValue: { type: [String, Function], default: null },
    placeholder: { type: String, default: '' },
    required: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    hint: { type: String, default: '' },
    filter: { type: Boolean, default: false },
    filterPlaceholder: { type: String, default: 'Suchen...' },
    emptyMessage: { type: String, default: 'Keine Einträge gefunden.' },
    showToggleAll: { type: Boolean, default: true },
})

const model = defineModel({ default: () => [] })
const emit = defineEmits(['change', 'open', 'close'])

const toggleAllButtonRef = ref(null)

const {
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
    moveActiveIndex,
    open,
    close,
    toggle,
    clearErrorIfValidated,
} = useSelectBase(props, model, emit, {
    isEmpty: (val) => !Array.isArray(val) || val.length === 0,
    emptyErrorMessage: 'Wählen Sie mindestens eine Option aus.',
    onOpenFocus: ({ filterInputRef, listRef }) => {
        if (props.filter && filterInputRef.value) {
            filterInputRef.value.focus()
        } else if (listRef.value) {
            listRef.value.focus()
        }
    },
})

const focusTrapOptions = {
    escapeDeactivates: false,
    clickOutsideDeactivates: true,
    returnFocusOnDeactivate: false,
    fallbackFocus: () => listRef.value || toggleAllButtonRef.value || floatingRef.value,
}

const currentValues = computed(() => (Array.isArray(model.value) ? model.value : []))

const isSelected = (option) => {
    const target = getValue(option)
    return currentValues.value.some((item) => item === target)
}

const selectedOptions = computed(() => {
    return props.options.filter((option) => isSelected(option))
})

const allFilteredSelected = computed(() => {
    if (filteredOptions.value.length === 0) return false
    return filteredOptions.value.every((option) => isSelected(option))
})

const commitSelection = (nextValues) => {
    model.value = nextValues
    clearErrorIfValidated()
    emit('change', {
        value: nextValues,
        options: props.options.filter((option) => nextValues.includes(getValue(option))),
    })
}

const toggleOption = (option, index) => {
    if (props.disabled || option == null) return
    if (typeof index === 'number') {
        activeIndex.value = index
    }

    const val = getValue(option)
    const exists = currentValues.value.some((item) => item === val)
    const nextValues = exists
        ? currentValues.value.filter((item) => item !== val)
        : [...currentValues.value, val]

    commitSelection(nextValues)
}

const toggleAllFiltered = () => {
    if (props.disabled) return
    const filteredVals = filteredOptions.value.map((option) => getValue(option))

    if (allFilteredSelected.value) {
        const nextValues = currentValues.value.filter((item) => !filteredVals.includes(item))
        commitSelection(nextValues)
    } else {
        const merged = new Set([...currentValues.value, ...filteredVals])
        commitSelection(Array.from(merged))
    }
}

const onTriggerKeydown = async (event) => {
    if (props.disabled) return
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault()
        if (!isOpen.value) await open()
    }
}

const onFilterKeydown = async (event) => {
    if (event.key === 'ArrowDown') {
        event.preventDefault()
        await moveActiveIndex(1)
    } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        await moveActiveIndex(-1)
    } else if (event.key === 'Enter') {
        event.preventDefault()
        if (activeIndex.value >= 0 && filteredOptions.value[activeIndex.value]) {
            toggleOption(filteredOptions.value[activeIndex.value], activeIndex.value)
        }
    }
}

const onListFocus = () => {
    if (filteredOptions.value.length > 0 && activeIndex.value < 0) {
        activeIndex.value = 0
    }
}

const onListKeydown = async (event) => {
    if (props.disabled) return
    if (event.key === 'ArrowDown') {
        event.preventDefault()
        await moveActiveIndex(1)
    } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        await moveActiveIndex(-1)
    } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        if (activeIndex.value >= 0 && filteredOptions.value[activeIndex.value]) {
            toggleOption(filteredOptions.value[activeIndex.value], activeIndex.value)
        }
    }
}

const onOverlayKeydown = (event) => {
    if (!props.showToggleAll || filteredOptions.value.length === 0) return
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
        event.preventDefault()
        toggleAllFiltered()
    }
}
</script>
<style lang="scss">
$sui-multiselect-display-padding-block: var(--comp-form-spacing-option-v);
$sui-multiselect-display-padding-inline: var(--comp-form-spacing-field-padding-h);
$sui-multiselect-display-line-height: var(--comp-form-text-line-height-default);
$sui-multiselect-display-font-size: var(--comp-form-text-size-default);
$sui-multiselect-display-color: var(--comp-form-color-text-default);
$sui-multiselect-display-gap: var(--comp-form-spacing-group-gap);
$sui-multiselect-placeholder-color: var(--comp-form-color-text-subtle);
$sui-multiselect-toggle-padding: var(--comp-form-spacing-option-v);
$sui-multiselect-toggle-radius: var(--comp-form-border-radius-control);
$sui-multiselect-focus-outline-width: 2px;
$sui-multiselect-focus-outline-style: solid;
$sui-multiselect-focus-outline-color: var(--comp-form-color-outline-focus);
$sui-multiselect-checkbox-size: var(--comp-form-text-size-default);
$sui-multiselect-checkbox-border-width: var(--comp-form-border-width-default);
$sui-multiselect-checkbox-border-style: var(--comp-form-border-style-default);
$sui-multiselect-checkbox-border-color: var(--comp-form-color-border-default);
$sui-multiselect-checkbox-bg: var(--comp-form-color-bg-field);
$sui-multiselect-checkbox-radius: var(--comp-form-border-radius-control);
$sui-multiselect-checkbox-color: var(--comp-form-color-border-focus);
$sui-multiselect-checkbox-checked-border-color: var(--comp-form-color-border-focus);
$sui-multiselect-option-gap: calc(var(--comp-form-spacing-group-gap) * 2);
$sui-multiselect-option-selected-bg: var(--comp-form-color-bg-option-selected-subtle);
$sui-multiselect-option-selected-weight: var(--comp-form-text-weight-option-selected-subtle);

.sui-multiselect {
    min-height: 32px;

    &-display-container {
        display: flex;
        align-items: center;
        flex: 1;
        min-width: 0;
        overflow: hidden;
    }

    &-display {
        flex: 1;
        min-width: 0;
        padding: $sui-multiselect-display-padding-block $sui-multiselect-display-padding-inline;
        font-size: $sui-multiselect-display-font-size;
        line-height: $sui-multiselect-display-line-height;
        color: $sui-multiselect-display-color;
        display: flex;
        align-items: center;
        gap: $sui-multiselect-display-gap;
        flex-wrap: wrap;

        &.is-placeholder {
            color: $sui-multiselect-placeholder-color;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex-wrap: nowrap;
        }
    }
}

.sui-multiselect-overlay {
    .sui-multiselect-trap-content {
        width: 100%;
    }

    .sui-multiselect-header {
        display: flex;
        align-items: center;
        gap: 10px;
    }

    .sui-multiselect-toggle-all {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: $sui-multiselect-toggle-padding;
        margin: 0;
        background: transparent;
        border: none;
        border-radius: $sui-multiselect-toggle-radius;
        cursor: pointer;
        flex-shrink: 0;

        &:focus-visible {
            outline: $sui-multiselect-focus-outline-width $sui-multiselect-focus-outline-style $sui-multiselect-focus-outline-color;
            outline-offset: 1px;
        }
    }

    .sui-multiselect-checkbox-box {
        width: $sui-multiselect-checkbox-size;
        height: $sui-multiselect-checkbox-size;
        border: $sui-multiselect-checkbox-border-width $sui-multiselect-checkbox-border-style $sui-multiselect-checkbox-border-color;
        background-color: $sui-multiselect-checkbox-bg;
        border-radius: $sui-multiselect-checkbox-radius;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        color: $sui-multiselect-checkbox-color;

        &.is-checked {
            border-color: $sui-multiselect-checkbox-checked-border-color;
        }
    }

    .sui-multiselect-filter-wrapper {
        position: relative;
        display: flex;
        align-items: center;
        flex: 1;
    }

    .sui-multiselect-list {
        &:focus-visible {
            outline: $sui-multiselect-focus-outline-width $sui-multiselect-focus-outline-style $sui-multiselect-focus-outline-color;
            outline-offset: -2px;
        }
    }

    .sui-multiselect-option {
        display: flex;
        align-items: center;
        gap: $sui-multiselect-option-gap;

        &--selected {
            background-color: $sui-multiselect-option-selected-bg;
            font-weight: $sui-multiselect-option-selected-weight;
        }
    }
}
</style>