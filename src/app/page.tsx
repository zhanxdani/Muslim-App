import {config} from '@/config'
import {loadContent} from '@/content/load'
import {Home} from '@/ui/Home'
import {Shell} from '@/ui/Shell'
export default function HomePage() {
  const {lessons, tests} = loadContent(config.mode)
  return <Shell active="path"><Home lessons={lessons.map(({id, stage, title, minutes}) => ({id, stage, title, minutes}))} tests={tests.map(t => t.stage)} /></Shell>
}
