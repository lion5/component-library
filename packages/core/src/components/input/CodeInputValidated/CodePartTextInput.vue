<template>
  <BaseInputWrapper
    :show-error-icon="false"
    :show-placeholder="true"
  >
    <input
      :id="`code-input-${index}`"
      :class="{
        dirty: meta?.dirty,
        valid: meta?.touched && meta?.valid,
        invalid: meta?.touched && (!meta?.valid || errors)
      }"
      :inputmode="inputMode"
      :maxlength="maxChars"
      :placeholder="placeholder"
      :style="`--input-size: ${maxChars}ch;`"
      :value="code"
      autocapitalize="characters"
      autocomplete="off"
      autocorrect="off"
      spellcheck="false"
      @keydown="handleKeydown"
      @input.capture="addInput"
      @paste.prevent="handlePasteEvent"
    />
  </BaseInputWrapper>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { allowedCodeCharacters } from '@core/components/input/CodeInputValidated/codeInputValidation'
import type { FieldMeta } from 'vee-validate'
import BaseInputWrapper from '@core/components/input/BaseInputWrapper/BaseInputWrapper.vue'

const props = withDefaults(
  defineProps<{
    errors?: string[]
    value: string
    code: string
    maxChars?: number
    index: number
    placeholderChar?: string
    meta: FieldMeta<string>
    inputMode: 'text' | 'numeric' | undefined
  }>(),
  {
    errors: undefined,
    maxChars: 4,
    placeholderChar: 'X'
  }
)

const emit = defineEmits<{
  (e: 'update:inputCode', value: string): void
  (e: 'handle-paste', value: string): void
  (e: 'change-input', value: number): void
  (e: 'wrong-field-input', value: { index: number; key: string }): void
}>()

const handlePasteEvent = (event: ClipboardEvent) => {
  const newCode = code.value + (event.clipboardData?.getData('text/plain') || '')
  const normalizedNewCode = normalizeInputCode(newCode)
  emit('handle-paste', normalizedNewCode)
}

/**
 * Handles every change of the field value (typing, deleting, IME composition, paste, autofill).
 *
 * Virtual keyboards (e.g. SwiftKey, Gboard, Samsung Keyboard on Android) don't tell in `keydown`
 * which key was pressed (`key: 'Unidentified' | 'Process'`, keyCode 229). The actual change is
 * only available here, so all editing and navigation logic lives in the input event.
 */
const addInput = (event: Event) => {
  const input = event.target as HTMLInputElement
  const inputType = (event as InputEvent).inputType ?? ''
  const oldValue = code.value
  const newValue = normalizeInputCode(input.value).substring(0, props.maxChars)
  // `inputType` is missing in older browsers, so the length diff is the fallback.
  // Composition rewrites (`insertCompositionText` with the whole word) are detected by the diff too.
  const isDeletion = inputType.startsWith('delete') || newValue.length < oldValue.length
  const isInsertion = !isDeletion && newValue.length > oldValue.length

  // Only redirect added characters, never deletions or rewrites of the field's own text
  const firstEmptyFieldIndex = Math.floor(props.code.length / props.maxChars)
  if (isInsertion && props.index !== firstEmptyFieldIndex) {
    input.value = oldValue
    emit('wrong-field-input', {
      index: firstEmptyFieldIndex,
      key: newValue.substring(oldValue.length)
    })
    return
  }

  // Show the normalized value immediately, even if it equals the old value (no re-render then).
  // Only touch the DOM if needed, as setting the value interrupts an active IME composition.
  if (input.value !== newValue) {
    input.value = newValue
  }
  if (newValue !== oldValue) {
    code.value = newValue
  }

  if (isDeletion && newValue.length === 0) {
    // Jump back as soon as the field gets empty: on virtual keyboards a Backspace in an
    // already empty field fires no input event and an unidentifiable keydown only.
    emit('change-input', props.index - 1)
  } else if (isInsertion && newValue.length === props.maxChars) {
    emit('change-input', props.index + 1)
  }
}

/**
 * Keydown events of virtual keyboards / IMEs don't contain the pressed key
 * (Chrome Android: `Unidentified`, Firefox Android: `Process`, keyCode 229 for both).
 */
const isImeKeyEvent = (event: KeyboardEvent) =>
  event.isComposing ||
  event.keyCode === 229 ||
  event.key === 'Unidentified' ||
  event.key === 'Process'

const isCodeCharacterKey = (event: KeyboardEvent) =>
  event.key.length === 1 &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.altKey &&
  normalizeInputCode(event.key).length === 1

/**
 * Navigation for hardware keyboards only. Everything else is handled in `addInput`.
 */
const handleKeydown = (event: KeyboardEvent) => {
  if (isImeKeyEvent(event)) {
    return
  }
  const input = event.target as HTMLInputElement

  if (event.key === 'Backspace' && input.value.length === 0) {
    event.preventDefault()
    emit('change-input', props.index - 1)
    return
  }

  // Typing at the end of a full field continues in the next field
  if (
    isCodeCharacterKey(event) &&
    input.value.length >= props.maxChars &&
    input.selectionStart === input.value.length &&
    input.selectionEnd === input.value.length
  ) {
    emit('change-input', props.index + 1)
  }
}

const normalizeInputCode = (code: string) => {
  if (code == undefined) {
    return ''
  }
  let newCode = code.toUpperCase()

  // Remove non code characters
  const regex = new RegExp(`[^${allowedCodeCharacters}]`, 'g')
  newCode = newCode.replace(regex, '')

  return newCode
}

const code = computed({
  get() {
    return normalizeInputCode(props.value)
  },
  set(value: string) {
    emit('update:inputCode', value)
  }
})
const placeholder = computed(() => props.placeholderChar.repeat(props.maxChars))
</script>

<style lang="scss" scoped>
input {
  // Calculate the width of the input based on the number of characters with the factor 1.5 for extra space
  width: calc(1 * var(--input-size) + 2 * var(--space-md)) !important;
  padding-block: var(--space-sm) !important;
  padding-inline: var(--space-sm) !important;
  text-align: center;
  font-family: monospace;
}
</style>
