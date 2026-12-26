const WORDS =
  'amber anchor apple arrow aspen autumn badger bamboo banjo barley basil beacon beetle berry birch bison blossom bramble breeze brook bubble butter cactus camel candle canyon carrot castle cedar cello cherry cinder clover cobalt cocoa comet copper coral cotton cougar cricket crystal cypress daisy damson dawn delta denim desert dolphin dragon dune eagle echo ember falcon feather fennel fern fiddle finch fjord flint forest fossil fox galaxy garden garnet gecko ginger glacier goose granite grape gravel grove guitar hammer harbour harvest hazel heron hickory hollow honey hornet indigo iris island ivory ivy jackal jaguar jasmine jigsaw jungle juniper kestrel kettle kiwi koala lagoon lantern lark laurel lavender lemon lichen lilac linen lizard llama lobster lotus lupin lynx magnet magpie mango maple marble meadow melon meteor midnight mint mirror mistral moose mosaic moss mountain mustard nebula nectar nettle nickel nimbus nutmeg oak oasis ocean olive onyx opal orbit orchard orchid osprey otter owl oyster paddle panda papaya parsley pebble pecan pelican pepper petal phoenix piano pine planet plum poppy prairie prism puffin pumpkin quail quartz quiver rabbit radish rain raven reef ribbon ridge river robin rocket rosemary ruby saffron sage salmon sand sapphire satin scarlet shadow shell silver sketch slate snow sorrel sparrow spruce squid stone storm summit sunset swallow swan tadpole tango teal temple thistle thunder tiger timber topaz tulip tundra turnip turtle umber valley vanilla velvet violet violin walnut walrus willow winter wren yarrow zebra zephyr'.split(
    ' '
  );

function pick(count: number) {
  // Leaves out the numbers at the end that would make some words more likely.
  const limit = 2 ** 32 - (2 ** 32 % count);
  while (true) {
    const [value] = crypto.getRandomValues(new Uint32Array(1));
    if (value! < limit) return value! % count;
  }
}

/** Makes a password that is easy to read out, such as `maple-otter-heron-41`. */
export function makePassword() {
  return [...Array.from({ length: 3 }, () => WORDS[pick(WORDS.length)]), 10 + pick(90)].join('-');
}
