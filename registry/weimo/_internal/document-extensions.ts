// Adapted from weimo-ui-editor 0.4.3. MIT notice in document-card.tsx.
import { Extension, wrappingInputRule } from '@tiptap/core'
import type { Editor } from '@tiptap/core'
import Blockquote from '@tiptap/extension-blockquote'
import { ListItem, OrderedList } from '@tiptap/extension-list'
import Placeholder from '@tiptap/extension-placeholder'
import { TextSelection } from '@tiptap/pm/state'
import StarterKit from '@tiptap/starter-kit'

const WdfBlockquote = Blockquote.extend({
  content: 'paragraph+',
})

const WdfListItem = ListItem.extend({
  content: 'paragraph',
})

function handleWdfListBoundaryBackspace(editor: Editor): boolean {
  const { state } = editor
  const { selection } = state

  if (!selection.empty) return false

  const { $from } = selection

  if (
    $from.depth !== 1 ||
    $from.parent.type !== state.schema.nodes.paragraph ||
    $from.parent.content.size !== 0 ||
    $from.parentOffset !== 0
  ) {
    return false
  }

  const blockIndex = $from.index(0)

  if (blockIndex === 0) return false

  const previousBlock = state.doc.child(blockIndex - 1)

  if (
    previousBlock.type !== state.schema.nodes.bulletList &&
    previousBlock.type !== state.schema.nodes.orderedList
  ) {
    return false
  }

  const blockStart = $from.before()
  const blockEnd = $from.after()

  return editor.commands.command(({ tr, dispatch }) => {
    if (!dispatch) return true

    tr.delete(blockStart, blockEnd)
    tr.setSelection(TextSelection.near(tr.doc.resolve(blockStart), -1))
    tr.scrollIntoView()
    dispatch(tr)

    return true
  })
}

const WdfListBoundaryKeymap = Extension.create({
  name: 'wdfListBoundaryKeymap',

  priority: 1_000,
  addKeyboardShortcuts() {
    return {
      Backspace: () => handleWdfListBoundaryBackspace(this.editor),
      'Mod-Backspace': () => handleWdfListBoundaryBackspace(this.editor),
    }
  },
})

const WDF_MAX_LIST_START = 0xffff_ffff

export function findWdfOrderedListInput(text: string) {
  const match = /^([1-9]\d*)\.\s$/.exec(text)

  if (!match) return null

  const start = Number(match[1])

  if (!Number.isSafeInteger(start) || start > WDF_MAX_LIST_START) return null

  return {
    index: match.index,
    text: match[0],
    replaceWith: match[1]!,
  }
}

const WdfOrderedList = OrderedList.extend({
  addAttributes() {
    return {
      start: {
        default: 1,
        parseHTML: (element) => {
          const start = Number.parseInt(element.getAttribute('start') ?? '', 10)

          return Number.isInteger(start) && start >= 1 && start <= WDF_MAX_LIST_START ? start : 1
        },
      },
    }
  },
  addInputRules() {
    return [
      wrappingInputRule({
        find: findWdfOrderedListInput,
        type: this.type,
        getAttributes: (match) => ({ start: Number(match[1]) }),
        joinPredicate: (match, node) => node.childCount + node.attrs.start === Number(match[1]),
      }),
    ]
  },

  addProseMirrorPlugins() {
    return []
  },
})

export function createRichEditorExtensions(placeholder: string): Extension[] {
  return [
    StarterKit.configure({
      blockquote: false,
      code: false,
      codeBlock: false,
      hardBreak: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      horizontalRule: false,
      italic: false,
      link: false,
      listItem: false,
      orderedList: false,
      strike: false,
      trailingNode: false,
      underline: false,
    }),
    WdfBlockquote,
    WdfListItem,
    WdfOrderedList,
    WdfListBoundaryKeymap,
    Placeholder.configure({ placeholder }),
  ] as Extension[]
}
