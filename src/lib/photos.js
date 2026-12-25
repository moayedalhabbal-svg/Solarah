// Photos from Unsplash (unsplash.com/license: free to use), loaded from its own server.
// Each address was opened and looked at on 25 December 2026.
const at = id => width => `https://images.unsplash.com/photo-${id}?w=${width}&q=75&auto=format&fit=crop`

export const PHOTOS = {
  roof: at('1509391366360-2e959784a276'), // a row of panels under white clouds
  sky: at('1508514177221-188b1cf16e9d'), // panels low against a blue sky
  field: at('1497440001374-f26997328c1b'), // panels on grass, seen from above
  sunset: at('1466611653911-95081537e5b7'), // wind turbines at sunset
  leaves: at('1518173946687-a4c8892bbd9f'), // sunlit leaves
  plug: at('1593941707882-a5bba14938c7'), // a car being charged
}
