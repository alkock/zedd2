import * as assert from 'assert'
import { deserialize, serialize } from 'serializr'
import { findOttName } from 'zedd-platform/out/src/ott/ott-work-location'
import { toWorkLocation } from 'zedd-platform/out/src/replicon/replicon-api-export'

import { ZeddSettings } from './ZeddSettings'

const location = (key: string, label: string) => ({ key, label, value: { key } })

describe('ZeddSettings', () => {
  describe('addKnownWorkLocations', () => {
    it('adds new work locations sorted by label and keeps the other platform', () => {
      const settings = new ZeddSettings()
      settings.addKnownWorkLocations('OTT', [location('o', 'OTT location')])
      settings.addKnownWorkLocations('REPLICON', [location('b', 'Office'), location('a', 'Home')])

      assert.deepStrictEqual(
        settings.knownWorkLocations.REPLICON!.map((l) => l.label),
        ['Home', 'Office'],
      )
      assert.deepStrictEqual(
        settings.knownWorkLocations.OTT!.map((l) => l.key),
        ['o'],
      )
    })

    it('keeps known work locations and updates the label of a found one', () => {
      const settings = new ZeddSettings()
      settings.addKnownWorkLocations('REPLICON', [location('a', 'Home'), location('b', 'Office')])
      settings.addKnownWorkLocations('REPLICON', [location('a', 'Home office')])

      assert.deepStrictEqual(
        settings.knownWorkLocations.REPLICON!.map((l) => [l.key, l.label]),
        [
          ['a', 'Home office'],
          ['b', 'Office'],
        ],
      )
    })
  })

  it('reads settings without work locations', () => {
    const settings = deserialize(ZeddSettings, { startHour: 9 })
    assert.deepStrictEqual(settings.defaultWorkLocation, {})
    assert.deepStrictEqual(settings.knownWorkLocations, {})
  })

  it('saves the default work location', () => {
    const settings = new ZeddSettings()
    settings.defaultWorkLocation = { REPLICON: location('a', 'Home') }
    const read = deserialize(
      ZeddSettings,
      JSON.parse(JSON.stringify(serialize(settings))) as Record<string, unknown>,
    )
    assert.deepStrictEqual(read.defaultWorkLocation, { REPLICON: location('a', 'Home') })
  })
})

describe('Replicon toWorkLocation', () => {
  const definition = { uri: 'urn:field:1', displayText: 'Work Location' }

  it('takes the work location fields with the tag name as label', () => {
    const result = toWorkLocation({
      extensionFieldValues: [
        { definition, tag: { uri: 'urn:tag:home', displayText: 'Home Office' } },
        { definition: { uri: 'urn:field:2', displayText: 'Comment' }, textValue: 'x' },
      ],
    })
    assert.deepStrictEqual(result, {
      key: JSON.stringify([{ definition: { uri: 'urn:field:1' }, tag: { uri: 'urn:tag:home' } }]),
      label: 'Home Office',
      value: [{ definition: { uri: 'urn:field:1' }, tag: { uri: 'urn:tag:home' } }],
    })
  })

  it('falls back to the text value or the tag uri as label', () => {
    assert.strictEqual(
      toWorkLocation({ extensionFieldValues: [{ definition, textValue: 'Berlin' }] })?.label,
      'Berlin',
    )
    assert.strictEqual(
      toWorkLocation({ extensionFieldValues: [{ definition, tag: { uri: 'urn:tag:x' } }] })?.label,
      'urn:tag:x',
    )
  })

  it('returns nothing for entries without work location', () => {
    assert.strictEqual(toWorkLocation({ extensionFieldValues: [{ definition }] }), undefined)
    assert.strictEqual(toWorkLocation({}), undefined)
  })
})

describe('OTT findOttName', () => {
  it('finds work locations and places of work nested by id', () => {
    const json = {
      data: [
        { id: 1604387, name: 'GERMANY', workPlaces: [{ id: 1604435, name: 'Office' }] },
        { id: 1604388, name: 'FRANCE', workPlaces: [] },
      ],
    }
    assert.strictEqual(findOttName(json, 1604387), 'GERMANY')
    assert.strictEqual(findOttName(json, 1604435), 'Office')
    assert.strictEqual(findOttName(json, 1604388), 'FRANCE')
    assert.strictEqual(findOttName(json, 42), undefined)
  })

  it('takes the name that belongs to the id in flat objects', () => {
    const json = [
      {
        workLocationId: 1604387,
        workLocationName: 'GERMANY',
        workPlaceId: 1604435,
        workPlaceName: 'Home office',
      },
    ]
    assert.strictEqual(findOttName(json, 1604387), 'GERMANY')
    assert.strictEqual(findOttName(json, 1604435), 'Home office')
  })

  it('does not take a name it cannot assign to the id', () => {
    const json = [{ workLocationId: 1604387, workPlaceId: 1604435, name: 'GERMANY' }]
    assert.strictEqual(findOttName(json, 1604435), undefined)
  })

  it('takes a generic name if the object has only one id', () => {
    assert.strictEqual(
      findOttName([{ workPlaceId: '1604435', label: 'Client' }], 1604435),
      'Client',
    )
    assert.strictEqual(findOttName(undefined, 1), undefined)
  })
})
