import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { type defineComponent, nextTick } from 'vue'
import CodeInput from '@core/components/input/CodeInputValidated/CodeInputValidated.vue'
import CodePartTextInput from '@core/components/input/CodeInputValidated/CodePartTextInput.vue'

describe('CodeInput.vue', () => {
  let wrapper: ReturnType<typeof defineComponent>

  beforeEach(() => {
    wrapper = mount(CodeInput, {
      props: {
        name: 'name'
      }
    })
  })
  describe(':props', () => {
    it(':code - is applied to inputgroup', async () => {
      await wrapper.setProps({ code: '1234ABCD' })
      await flushPromises()
      //check the two input fields if the code is applied
      expect(wrapper.findAll('input').at(0).element.value).toBe('1234')
      expect(wrapper.findAll('input').at(1).element.value).toBe('ABCD')
    })
    it(':partLength - is applied to inputgroup', async () => {
      await wrapper.setProps({ partLength: 4 })
      await flushPromises()
      //check the two input fields if the partLength is applied
      expect(wrapper.findAll('input').at(0).attributes('maxlength')).toBe('4')
      expect(wrapper.findAll('input').at(1).attributes('maxlength')).toBe('4')
    })
  })

  describe('@events', () => {
    it('@update:code - emit 1234 if user types 1234', async () => {
      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '1')
      await flushPromises()

      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '12')
      await flushPromises()

      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '123')
      await flushPromises()

      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '1234')
      await flushPromises()

      expect(wrapper.emitted()).toHaveProperty('update:code')
      expect(wrapper.emitted('update:code')).toHaveLength(4)
      expect(wrapper.emitted('update:code').at(0)).toStrictEqual(['1'])
      expect(wrapper.emitted('update:code').at(1)).toStrictEqual(['12'])
      expect(wrapper.emitted('update:code').at(2)).toStrictEqual(['123'])
      expect(wrapper.emitted('update:code').at(3)).toStrictEqual(['1234'])
      expect(wrapper.find('input').element.value).toBe('1234')
    })
    it('@update:code - emit 1234ABCD if user types 1234ABCD', async () => {
      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '1')
      await flushPromises()

      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '12')
      await flushPromises()

      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '123')
      await flushPromises()

      wrapper.findComponent(CodePartTextInput).vm.$emit('update:inputCode', '1234')
      await flushPromises()

      wrapper.findAllComponents(CodePartTextInput).at(1).vm.$emit('update:inputCode', 'A')
      await flushPromises()

      wrapper.findAllComponents(CodePartTextInput).at(1).vm.$emit('update:inputCode', 'AB')
      await flushPromises()

      wrapper.findAllComponents(CodePartTextInput).at(1).vm.$emit('update:inputCode', 'ABC')
      await flushPromises()

      wrapper.findAllComponents(CodePartTextInput).at(1).vm.$emit('update:inputCode', 'ABCD')
      await flushPromises()

      expect(wrapper.emitted()).toHaveProperty('update:code')
      expect(wrapper.emitted('update:code')).toHaveLength(8)
      expect(wrapper.emitted('update:code').at(0)).toStrictEqual(['1'])
      expect(wrapper.emitted('update:code').at(1)).toStrictEqual(['12'])
      expect(wrapper.emitted('update:code').at(2)).toStrictEqual(['123'])
      expect(wrapper.emitted('update:code').at(3)).toStrictEqual(['1234'])
      expect(wrapper.emitted('update:code').at(4)).toStrictEqual(['1234A'])
      expect(wrapper.emitted('update:code').at(5)).toStrictEqual(['1234AB'])
      expect(wrapper.emitted('update:code').at(6)).toStrictEqual(['1234ABC'])
      expect(wrapper.emitted('update:code').at(7)).toStrictEqual(['1234ABCD'])
      expect(wrapper.emitted('input-finished')).toStrictEqual([['1234ABCD']])

      const allEmittedEvents = Object.keys(wrapper.emitted())
      const updateCodeLastIndex = allEmittedEvents.lastIndexOf('update:code')
      const inputFinishedIndex = allEmittedEvents.indexOf('input-finished')
      expect(inputFinishedIndex).toBeGreaterThan(updateCodeLastIndex)
    })
    it('@input-finished - emit 1234ABCD if user pastes 1234ABCDE', async () => {
      wrapper.findComponent(CodePartTextInput).vm.$emit('handle-paste', '1234ABCDE')
      await flushPromises()
      expect(wrapper.emitted('update:code').at(0)).toStrictEqual(['1234ABCD'])
      expect(wrapper.emitted('input-finished')).toStrictEqual([['1234ABCD']])

      const allEmittedEvents = Object.keys(wrapper.emitted())
      const updateCodeLastIndex = allEmittedEvents.lastIndexOf('update:code')
      const inputFinishedIndex = allEmittedEvents.indexOf('input-finished')
      expect(inputFinishedIndex).toBeGreaterThan(updateCodeLastIndex)
    })
    it('handles wrong field input by appending value and focusing correct field', async () => {
      const wrapper = mount(CodeInput, {
        props: {
          name: 'name',
          code: '',
          partLength: 4,
          partNumber: 2
        }
      })

      const secondInput = wrapper.findAllComponents(CodePartTextInput).at(1)
      if (!secondInput) return
      secondInput.vm.$emit('wrong-field-input', { index: 0, key: '5' })
      await flushPromises()

      const emittedCode = wrapper.emitted('update:code')
      expect(emittedCode).toBeTruthy()
      expect(emittedCode?.[0]).toStrictEqual(['5'])

      const firstInput = wrapper.findAll('input').at(0)
      if (!firstInput) return
      expect(firstInput.element.value).toBe('5')
    })
  })
})

/**
 * Simulates how browsers deliver a key press on different keyboards:
 * `keydown` -> (if not prevented) change the value of the element that is focused
 * *after* keydown and dispatch `input` -> `keyup`.
 *
 * - desktop: hardware keyboard, real `key`/`keyCode`, `insertText` / `deleteContentBackward`
 * - androidIme: Chrome on Android (SwiftKey, Gboard, Samsung Keyboard): `key: 'Unidentified'`, keyCode 229
 * - androidComposition: IME composing the field content as a word: `insertCompositionText`, data = word
 * - firefoxAndroid: Firefox on Android: `key: 'Process'`, keyCode 229
 * - legacy: virtual keyboard in a browser without `InputEvent.inputType`
 */
type KeyboardMode = 'desktop' | 'androidIme' | 'androidComposition' | 'firefoxAndroid' | 'legacy'
type KeyAction = 'Backspace' | { char: string }
type KeyInit = { key: string; keyCode: number; isComposing: boolean }

const allModes: KeyboardMode[] = [
  'desktop',
  'androidIme',
  'androidComposition',
  'firefoxAndroid',
  'legacy'
]
const imeModes: KeyboardMode[] = ['androidIme', 'androidComposition', 'firefoxAndroid', 'legacy']

function keyEventInit(mode: KeyboardMode, action: KeyAction): KeyInit {
  switch (mode) {
    case 'desktop':
      return action === 'Backspace'
        ? { key: 'Backspace', keyCode: 8, isComposing: false }
        : { key: action.char, keyCode: action.char.toUpperCase().charCodeAt(0), isComposing: false }
    case 'firefoxAndroid':
      return { key: 'Process', keyCode: 229, isComposing: false }
    case 'androidComposition':
      return { key: 'Unidentified', keyCode: 229, isComposing: true }
    default:
      return { key: 'Unidentified', keyCode: 229, isComposing: false }
  }
}

function dispatchKeyboardEvent(element: Element, type: 'keydown' | 'keyup', init: KeyInit) {
  const event = new KeyboardEvent(type, {
    key: init.key,
    isComposing: init.isComposing,
    bubbles: true,
    cancelable: true
  })
  Object.defineProperty(event, 'keyCode', { get: () => init.keyCode })
  Object.defineProperty(event, 'which', { get: () => init.keyCode })
  element.dispatchEvent(event)
  return event
}

function dispatchInput(
  element: HTMLInputElement,
  mode: KeyboardMode,
  action: KeyAction,
  newValue: string
) {
  if (mode === 'legacy') {
    element.dispatchEvent(new Event('input', { bubbles: true }))
    return
  }
  if (mode === 'androidComposition') {
    element.dispatchEvent(
      new InputEvent('input', {
        bubbles: true,
        inputType: 'insertCompositionText',
        data: newValue,
        isComposing: true
      })
    )
    return
  }
  element.dispatchEvent(
    new InputEvent('input', {
      bubbles: true,
      inputType: action === 'Backspace' ? 'deleteContentBackward' : 'insertText',
      data: action === 'Backspace' ? null : action.char
    })
  )
}

async function pressKey(mode: KeyboardMode, action: KeyAction) {
  const init = keyEventInit(mode, action)
  const keydown = dispatchKeyboardEvent(document.activeElement!, 'keydown', init)
  await nextTick()

  // The browser applies the key to the element that is focused after keydown
  const target = document.activeElement as HTMLInputElement
  if (!keydown.defaultPrevented) {
    const oldValue = target.value
    let newValue: string | undefined
    if (action === 'Backspace') {
      // Deleting in an empty field changes nothing -> no input event
      newValue = oldValue.length > 0 ? oldValue.slice(0, -1) : undefined
    } else {
      // maxlength blocks insertions into a full field -> no input event
      const full = target.maxLength >= 0 && oldValue.length >= target.maxLength
      newValue = full ? undefined : oldValue + action.char
    }
    if (newValue !== undefined) {
      target.value = newValue
      target.setSelectionRange(newValue.length, newValue.length)
      dispatchInput(target, mode, action, newValue)
    }
  }
  await flushPromises()
  dispatchKeyboardEvent(document.activeElement!, 'keyup', init)
  await flushPromises()
}

async function typeText(mode: KeyboardMode, text: string) {
  for (const char of text) {
    await pressKey(mode, { char })
  }
}

async function pressBackspace(mode: KeyboardMode, times = 1) {
  for (let i = 0; i < times; i++) {
    await pressKey(mode, 'Backspace')
  }
}

describe('CodeInputValidated keyboard handling', () => {
  let wrapper: ReturnType<typeof mount<typeof CodeInput>>

  const mountCodeInput = async (code = '') => {
    wrapper = mount(CodeInput, {
      props: { name: 'code', code },
      attachTo: document.body
    })
    await flushPromises()
  }
  const inputs = () => wrapper.findAll('input').map((input) => input.element)
  const fieldValues = () => inputs().map((input) => input.value)
  const lastEmittedCode = () => wrapper.emitted<string[]>('update:code')?.at(-1)?.[0]
  const focusedIndex = () => inputs().indexOf(document.activeElement as HTMLInputElement)
  const tapField = (index: number) => {
    const input = inputs()[index]!
    input.focus()
    input.setSelectionRange(input.value.length, input.value.length)
  }

  afterEach(() => {
    wrapper.unmount()
  })

  describe.each(allModes)('%s', (mode) => {
    it('types 8 chars and advances to the second field after 4 chars', async () => {
      await mountCodeInput()
      tapField(0)

      await typeText(mode, 'ABCD')
      expect(focusedIndex()).toBe(1)

      await typeText(mode, '1234')
      expect(fieldValues()).toStrictEqual(['ABCD', '1234'])
      expect(lastEmittedCode()).toBe('ABCD1234')
      expect(wrapper.emitted('input-finished')).toStrictEqual([['ABCD1234']])
    })

    it('deletes all 8 chars from the second field and moves back to the first field', async () => {
      await mountCodeInput('ABCD1234')
      tapField(1)

      await pressBackspace(mode, 3)
      expect(fieldValues()).toStrictEqual(['ABCD', '1'])
      expect(focusedIndex()).toBe(1)

      await pressBackspace(mode)
      expect(fieldValues()).toStrictEqual(['ABCD', ''])
      expect(focusedIndex()).toBe(0)

      await pressBackspace(mode, 4)
      expect(fieldValues()).toStrictEqual(['', ''])
      expect(lastEmittedCode()).toBe('')
      expect(focusedIndex()).toBe(0)
    })

    it('deletes one char from a full first field and keeps the focus there', async () => {
      await mountCodeInput('ABCD')
      tapField(0)

      await pressBackspace(mode)

      expect(fieldValues()).toStrictEqual(['ABC', ''])
      expect(lastEmittedCode()).toBe('ABC')
      expect(focusedIndex()).toBe(0)
    })

    it('normalizes lowercase and removes disallowed chars', async () => {
      await mountCodeInput()
      tapField(0)

      await typeText(mode, 'ab-c%d1ü2')

      expect(fieldValues()).toStrictEqual(['ABCD', '12'])
      expect(lastEmittedCode()).toBe('ABCD12')
      expect(focusedIndex()).toBe(1)
    })

    it('redirects typing in a later empty field to the first empty field', async () => {
      await mountCodeInput('AB')
      tapField(1)

      await typeText(mode, 'C')

      expect(fieldValues()).toStrictEqual(['ABC', ''])
      expect(lastEmittedCode()).toBe('ABC')
      expect(focusedIndex()).toBe(0)
    })
  })

  describe.each(imeModes)('%s', (mode) => {
    it('does not move the focus on a keydown in a full field', async () => {
      await mountCodeInput('ABCD')
      tapField(0)

      const keydown = dispatchKeyboardEvent(
        document.activeElement!,
        'keydown',
        keyEventInit(mode, 'Backspace')
      )
      await flushPromises()

      expect(keydown.defaultPrevented).toBe(false)
      expect(focusedIndex()).toBe(0)
    })
  })

  describe('desktop', () => {
    // Virtual keyboards fire no input event for Backspace in an empty field, which is why
    // the focus already moves back when a field gets empty (see tests above).
    it('moves to the previous field on Backspace in an empty field', async () => {
      await mountCodeInput('ABCD')
      tapField(1)

      await pressBackspace('desktop')
      expect(fieldValues()).toStrictEqual(['ABCD', ''])
      expect(focusedIndex()).toBe(0)

      await pressBackspace('desktop')
      expect(fieldValues()).toStrictEqual(['ABC', ''])
      expect(focusedIndex()).toBe(0)
    })

    it('moves to the next field when typing an allowed char in a full field', async () => {
      await mountCodeInput('ABCD')
      tapField(0)

      await typeText('desktop', '1')

      expect(fieldValues()).toStrictEqual(['ABCD', '1'])
      expect(focusedIndex()).toBe(1)
    })

    it('does not block or redirect non-character keys like Tab or Enter', async () => {
      await mountCodeInput('ABCD')
      tapField(0)

      for (const key of ['Tab', 'Enter', 'ArrowLeft', 'Shift']) {
        const keydown = dispatchKeyboardEvent(document.activeElement!, 'keydown', {
          key,
          keyCode: 0,
          isComposing: false
        })
        expect(keydown.defaultPrevented).toBe(false)
        expect(focusedIndex()).toBe(0)
      }
    })
  })

  describe('paste', () => {
    it('pastes a formatted code across both fields', async () => {
      await mountCodeInput()
      tapField(0)

      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true })
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: { getData: () => 'abcd-1234' }
      })
      document.activeElement!.dispatchEvent(pasteEvent)
      await flushPromises()

      expect(pasteEvent.defaultPrevented).toBe(true)
      expect(fieldValues()).toStrictEqual(['ABCD', '1234'])
      expect(lastEmittedCode()).toBe('ABCD1234')
      expect(focusedIndex()).toBe(1)
    })

    it('normalizes text inserted via insertFromPaste', async () => {
      await mountCodeInput()
      tapField(0)

      const input = inputs()[0]!
      input.value = 'ab-c'
      input.dispatchEvent(
        new InputEvent('input', { bubbles: true, inputType: 'insertFromPaste', data: 'ab-c' })
      )
      await flushPromises()

      expect(fieldValues()).toStrictEqual(['ABC', ''])
      expect(lastEmittedCode()).toBe('ABC')
      expect(focusedIndex()).toBe(0)
    })
  })
})
