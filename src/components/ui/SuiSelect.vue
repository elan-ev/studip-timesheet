<template>
    <div class="sui-field-group" :class="{ 'sui-field-group--invalid': showError }" @keydown.escape="close(true)">
        <label :id="`${uuid}-label`" :for="uuid" class="sui-input-label">
            {{ label }}
            <span v-if="required" class="sui-field-required" aria-hidden="true">*</span>
        </label>

        <div ref="wrapperRef" class="sui-input-wrapper">
            <div :id="uuid" ref="triggerRef" role="combobox" class="sui-picker sui-select" :class="{
                'sui-picker--open': isOpen,
                'sui-picker--disabled': disabled,
                'sui-select--open': isOpen,
                'sui-select--disabled': disabled,
            }" :tabindex="disabled ? -1 : 0" :aria-labelledby="`${uuid}-label`"
                :aria-expanded="isOpen ? 'true' : 'false'" aria-haspopup="listbox" :aria-controls="listboxId"
                :aria-activedescendant="activeOptionId" :aria-disabled="disabled ? 'true' : 'false'"
                :aria-invalid="showError ? 'true' : 'false'" :aria-describedby="ariaDescribedBy" v-bind="$attrs"
                @click="toggle" @keydown="onKeydown">
                <span class="sui-select-display" :class="{ 'is-placeholder': selectedOption == null }">
                    <slot name="value" :value="selectedOption" :placeholder="placeholder">
                        {{ selectedOption != null ? getLabel(selectedOption) : placeholder }}
                    </slot>
                </span>

                <span class="sui-picker-dropdown sui-select-dropdown" aria-hidden="true">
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
            <div v-if="isOpen" ref="floatingRef" class="sui-picker-overlay sui-select-overlay" :style="floatingStyles">
                <div v-if="filter" class="sui-picker-filter-box sui-select-filter-box" @click.stop>
                    <input ref="filterInputRef" v-model="searchQuery" type="text"
                        class="sui-picker-filter-field sui-select-filter-field" :placeholder="filterPlaceholder"
                        :aria-label="filterPlaceholder" @keydown="onKeydown" />
                </div>

                <ul :id="listboxId" ref="listRef" role="listbox" class="sui-picker-list sui-select-list"
                    :aria-labelledby="`${uuid}-label`">
                    <li v-for="(option, index) in filteredOptions" :key="index" :id="`${uuid}-opt-${index}`"
                        role="option" class="sui-picker-option sui-select-option" :class="{
                            'sui-picker-option--selected': isSelected(option),
                            'sui-picker-option--focused': activeIndex === index,
                            'sui-select-option--selected': isSelected(option),
                            'sui-select-option--focused': activeIndex === index,
                        }" :aria-selected="isSelected(option) ? 'true' : 'false'"
                        @click.stop="selectOption(option, index)" @mousemove="activeIndex = index">
                        <slot name="option" :option="option" :index="index" :selected="isSelected(option)">
                            {{ getLabel(option) }}
                        </slot>
                    </li>

                    <li v-if="filteredOptions.length === 0" class="sui-picker-empty sui-select-empty">
                        <slot name="empty" :query="searchQuery">
                            {{ emptyMessage }}
                        </slot>
                    </li>
                </ul>

                <div v-if="$slots.footer" class="sui-picker-footer sui-select-footer" @click.stop>
                    <slot name="footer" :close="() => close(true)" />
                </div>
            </div>
        </Teleport>
    </div>
</template>

<script setup>
import { computed } from 'vue'
import SuiIcon from './SuiIcon.vue'
import { useSelectBase } from './../../composables'

defineOptions({
    name: 'SuiSelect',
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
})

const model = defineModel({ default: null })
const emit = defineEmits(['change', 'open', 'close'])

const isSelected = (option) => {
    if (model.value === undefined || model.value === null) return false
    return getValue(option) === model.value
}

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
    isEmpty: (val) => val === undefined || val === null || val === '',
    emptyErrorMessage: 'Dieses Feld darf nicht leer sein.',
    getInitialActiveIndex: (filtered) => {
        const selectedIdx = filtered.findIndex((option) => isSelected(option))
        return selectedIdx >= 0 ? selectedIdx : (filtered.length > 0 ? 0 : -1)
    },
})

const selectedOption = computed(() => {
    if (model.value === undefined || model.value === null) return null
    return props.options.find((option) => getValue(option) === model.value) ?? null
})

const selectOption = async (option, index) => {
    if (option == null) return
    const nextValue = getValue(option)
    const changed = model.value !== nextValue
    model.value = nextValue
    activeIndex.value = index

    clearErrorIfValidated()

    if (changed) {
        emit('change', {
            value: nextValue,
            option,
            label: getLabel(option),
        })
    }

    await close(true)
}

const onKeydown = async (event) => {
    if (props.disabled) return

    if (event.key === 'ArrowDown') {
        event.preventDefault()
        if (!isOpen.value) return open()
        await moveActiveIndex(1)
    } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        if (!isOpen.value) return open()
        await moveActiveIndex(-1)
    } else if (event.key === 'Enter' || event.key === ' ') {
        if (event.key === ' ' && props.filter && event.target === filterInputRef.value) {
            return
        }
        event.preventDefault()
        if (!isOpen.value) {
            await open()
        } else if (activeIndex.value >= 0 && filteredOptions.value[activeIndex.value]) {
            await selectOption(filteredOptions.value[activeIndex.value], activeIndex.value)
        }
    }
}
</script>
<style lang="scss" scoped>
.sui-select {
    --sui-select-padding-block: var(--comp-form-spacing-option-v);
    --sui-select-padding-inline: var(--comp-form-spacing-field-padding-h);
    --sui-select-font-size: var(--comp-form-text-size-default);
    --sui-select-line-height: var(--comp-form-text-line-height-default);
    --sui-select-value-color: var(--comp-form-color-text-default);
    --sui-select-placeholder-color: var(--comp-form-color-text-subtle);
    --sui-select-option-selected-bg: var(--comp-form-color-bg-option-selected);
    --sui-select-option-selected-color: var(--comp-form-color-text-option-selected);

    display: flex;
    align-items: center;
    font-size: var(--sui-select-font-size);
    line-height: var(--sui-select-line-height);

    &-display {
        flex: 1;
        min-width: 0;
        display: flex;
        align-items: center;
        padding: var(--sui-select-padding-block) var(--sui-select-padding-inline);
        color: var(--sui-select-value-color);

        &-value {
            flex: 1;
            min-width: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }

        &.is-placeholder {
            color: var(--sui-select-placeholder-color);
        }
    }
}

.sui-select-overlay {
    .sui-select-option--selected {
        background-color: var(--sui-select-option-selected-bg);
        color: var(--sui-select-option-selected-color);
    }
}
</style>