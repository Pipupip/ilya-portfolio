import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { api } from './api'
import { Configurator } from './three/Configurator'
import TopBar from './components/TopBar'
import Rail from './components/Rail'
import Viewport from './components/Viewport'
import ConfigPanel from './components/ConfigPanel'
import OrderPanel from './components/OrderPanel'
import Dossier from './components/Dossier'
import StatusBar from './components/StatusBar'

gsap.registerPlugin(ScrollTrigger)

function defaultConfig(catalog) {
  const model = catalog.models[0]
  const material = catalog.materials.find((item) => item.code === 'ABS-M30') || catalog.materials[0]
  return {
    model_code: model.code,
    material_code: material.code,
    color_code: material.colors[0].code,
    size: 'M',
    arm_length_mm: model.default_arm_mm,
    wall_mm: 2.4,
    infill_pct: 35,
    quantity: 1,
  }
}

export default function App() {
  const [catalog, setCatalog] = useState(null)
  const [config, setConfig] = useState(null)
  const [quote, setQuote] = useState(null)
  const [quoteState, setQuoteState] = useState('idle')
  const [quoteError, setQuoteError] = useState('')
  const [apiState, setApiState] = useState('boot')
  const [view, setView] = useState('solid')
  const [metrics, setMetrics] = useState(null)
  const [share, setShare] = useState(null)
  const [shareState, setShareState] = useState('idle')
  const [orderOpen, setOrderOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [clock, setClock] = useState('')
  const [bootKey, setBootKey] = useState(0)
  const [glState, setGlState] = useState('on')

  const viewportRef = useRef(null)
  const canvasRef = useRef(null)
  const sceneRef = useRef(null)
  const lastModel = useRef(null)

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setClock(`${now.toISOString().slice(11, 19)} utc`)
    }
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    const container = viewportRef.current
    if (!canvas || !container) return undefined

    let scene = null
    try {
      scene = new Configurator(canvas, container, { onMetrics: setMetrics })
      sceneRef.current = scene
      setGlState('on')
      window.__forma = { scene, gl: 'on', demo: true }
    } catch (error) {
      // No WebGL2 / blocked GPU: keep the configurator, demo quote and request form alive.
      sceneRef.current = null
      setGlState('off')
      window.__forma = { scene: null, gl: 'off', demo: true }
    }

    return () => {
      if (scene) scene.dispose()
      sceneRef.current = null
    }
  }, [])

  useEffect(() => {
    let alive = true
    setApiState('boot')

    api
      .catalog()
      .then(async (nextCatalog) => {
        if (!alive) return
        setCatalog(nextCatalog)
        setApiState('online')

        const code = new URLSearchParams(window.location.search).get('c')
        if (code) {
          try {
            const saved = await api.getConfiguration(code)
            if (!alive) return
            setConfig(saved.config)
            setQuote(saved.quote)
            setShare(saved.hash)
          } catch {
            if (!alive) return
            setConfig(defaultConfig(nextCatalog))
            setToast('shared build not found in this browser — default loaded')
          }
        } else {
          setConfig(defaultConfig(nextCatalog))
        }
      })
      .catch(() => {
        if (!alive) return
        setApiState('offline')
      })

    return () => {
      alive = false
    }
  }, [bootKey])

  useEffect(() => {
    if (!config) return undefined
    const controller = new AbortController()
    setQuoteState('calc')
    const timer = setTimeout(() => {
      api
        .quote(config, controller.signal)
        .then((nextQuote) => {
          setQuote(nextQuote)
          setQuoteState('ok')
          setQuoteError('')
        })
        .catch((error) => {
          if (error.name === 'AbortError') return
          setQuoteState('error')
          setQuoteError(error.message)
        })
    }, 180)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [config])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || !config) return
    const refit = lastModel.current !== config.model_code
    lastModel.current = config.model_code
    scene.setModel(config.model_code, config.arm_length_mm, refit)
  }, [config?.model_code, config?.arm_length_mm])

  useEffect(() => {
    const scene = sceneRef.current
    if (!scene || !catalog || !config) return
    const material = catalog.materials.find((item) => item.code === config.material_code)
    const color = material?.colors.find((item) => item.code === config.color_code)
    if (!material || !color) return
    scene.setFinish({
      family: material.family,
      hex: color.hex,
      roughness: color.roughness_hint,
      carbon: material.code.startsWith('CF'),
    })
  }, [catalog, config?.material_code, config?.color_code])

  useEffect(() => {
    if (!catalog || !config) return
    const size = catalog.sizes.find((item) => item.code === config.size)
    sceneRef.current?.setSize(size ? size.scale : 1)
  }, [catalog, config?.size])

  useEffect(() => {
    sceneRef.current?.setView(view)
  }, [view])

  useEffect(() => {
    if (!catalog) return undefined
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined
    const context = gsap.context(() => {
      gsap.from('[data-intro]', {
        y: 12,
        opacity: 0,
        duration: 0.55,
        stagger: 0.035,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
      })
    })
    return () => context.revert()
  }, [catalog])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    const context = gsap.context(() => {
      gsap.utils.toArray('[data-reveal]').forEach((element) => {
        gsap.fromTo(
          element,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: 'power2.out',
            scrollTrigger: { trigger: element, start: 'top 90%', once: true },
          },
        )
      })
    })

    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)

    return () => {
      window.removeEventListener('load', refresh)
      context.revert()
    }
  }, [])

  useEffect(() => {
    if (!catalog) return undefined
    const id = setTimeout(() => ScrollTrigger.refresh(), 240)
    return () => clearTimeout(id)
  }, [catalog])

  useEffect(() => {
    if (!toast) return undefined
    const id = setTimeout(() => setToast(''), 3200)
    return () => clearTimeout(id)
  }, [toast])

  const patchConfig = useCallback(
    (patch) => {
      setConfig((previous) => {
        if (!previous) return previous
        const next = { ...previous, ...patch }
        const model = catalog?.models.find((item) => item.code === next.model_code)
        if (model) {
          next.arm_length_mm = Math.min(model.max_arm_mm, Math.max(model.min_arm_mm, next.arm_length_mm))
        }
        return next
      })
      setShare(null)
      setShareState('idle')

      const url = new URL(window.location.href)
      if (url.searchParams.has('c')) {
        url.searchParams.delete('c')
        window.history.replaceState({}, '', url)
      }
    },
    [catalog],
  )

  const selectModel = useCallback(
    (code) => {
      const model = catalog?.models.find((item) => item.code === code)
      if (!model) return
      patchConfig({ model_code: code, arm_length_mm: model.default_arm_mm })
    },
    [catalog, patchConfig],
  )

  const selectMaterial = useCallback(
    (code) => {
      const material = catalog?.materials.find((item) => item.code === code)
      if (!material) return
      patchConfig({ material_code: code, color_code: material.colors[0].code })
    },
    [catalog, patchConfig],
  )

  const shareBuild = useCallback(async () => {
    if (!config || !quote) return
    setShareState('busy')
    try {
      let hash = share
      if (!hash) {
        const saved = await api.saveConfiguration(config)
        hash = saved.hash
        setShare(hash)
      }
      const url = new URL(window.location.href)
      url.searchParams.set('c', hash)
      window.history.replaceState({}, '', url)

      try {
        await navigator.clipboard.writeText(url.toString())
        setShareState('copied')
        setTimeout(() => setShareState('idle'), 2400)
      } catch {
        setShareState('manual')
      }
    } catch {
      setShareState('error')
      setToast('save failed — local storage unavailable')
    }
  }, [config, quote, share])

  const openOrder = useCallback(async () => {
    if (!config || !quote) return
    if (!share) {
      try {
        const saved = await api.saveConfiguration(config)
        setShare(saved.hash)
        const url = new URL(window.location.href)
        url.searchParams.set('c', saved.hash)
        window.history.replaceState({}, '', url)
      } catch {
        setToast('save failed — the demo request needs a locally stored build')
        return
      }
    }
    setOrderOpen(true)
  }, [config, quote, share])

  const shareUrl = useMemo(() => {
    if (!share || typeof window === 'undefined') return ''
    return `${window.location.origin}${window.location.pathname}?c=${share}`
  }, [share])

  return (
    <div className="flex min-h-screen flex-col bg-graphite">
      <TopBar apiState={apiState} clock={clock} quoteRef={quote?.quote_ref} />

      <main className="flex min-h-0 flex-col lg:h-[calc(100dvh_-_56px)] lg:flex-none">
        <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[56px_minmax(0,1fr)_400px] lg:grid-rows-[minmax(0,1fr)]">
          <Rail />
          <Viewport
            viewportRef={viewportRef}
            canvasRef={canvasRef}
            model={catalog?.models.find((item) => item.code === config?.model_code)}
            metrics={metrics}
            view={view}
            onView={setView}
            onPreset={(preset) => sceneRef.current?.focus(preset)}
            apiState={apiState}
            glState={glState}
            onRetry={() => setBootKey((value) => value + 1)}
          />
          <ConfigPanel
            catalog={catalog}
            config={config}
            quote={quote}
            quoteState={quoteState}
            quoteError={quoteError}
            share={share}
            shareState={shareState}
            shareUrl={shareUrl}
            apiState={apiState}
            onModel={selectModel}
            onMaterial={selectMaterial}
            onColor={(code) => patchConfig({ color_code: code })}
            onPatch={patchConfig}
            onShare={shareBuild}
            onOrder={openOrder}
          />
        </div>
        <StatusBar quoteRef={quote?.quote_ref} />
      </main>

      <Dossier catalog={catalog} apiBase={api.base} />

      <OrderPanel
        open={orderOpen}
        onClose={() => setOrderOpen(false)}
        configHash={share}
        config={config}
        catalog={catalog}
        quote={quote}
      />

      {toast ? (
        <div className="fixed bottom-10 left-5 z-[60] border border-line bg-graphite px-3 py-2 font-mono text-[10px] text-bone">
          {toast}
        </div>
      ) : null}
    </div>
  )
}
