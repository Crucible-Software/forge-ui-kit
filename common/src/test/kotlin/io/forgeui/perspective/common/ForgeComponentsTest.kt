package io.forgeui.perspective.common

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class ForgeComponentsTest {

    @Test
    fun `all 36 components have unique ids, schemas, palette icons, events, and per-component browser resources`() {
        assertThat(ForgeComponents.ALL).hasSize(36)

        val ids = ForgeComponents.ALL.map { it.id }
        assertThat(ids).doesNotHaveDuplicates()

        ForgeComponents.ALL.forEach { spec ->
            val descriptor = spec.descriptor
            assertThat(descriptor.id()).isEqualTo(spec.id)
            assertThat(descriptor.moduleId()).isEqualTo(ForgeMeta.MODULE_ID)
            assertThat(descriptor.schema()).isNotNull()
            assertThat(spec.icon).`as`("Designer palette icon for ${spec.id}").isNotNull()
            assertThat(descriptor.events()).hasSize(spec.events.size)

            val urls = descriptor.browserResources().map { it.path }
            assertThat(urls).contains("/res/forge-ui/forge-ui-utilities.css")
            assertThat(urls).contains("/res/forge-ui/forge-ui-${spec.bundleKey}.js")
            if (spec.hasCss) {
                assertThat(urls).contains("/res/forge-ui/forge-ui-${spec.bundleKey}.css")
            }
        }
    }

    @Test
    fun `the seven HMI components sit in their own palette category and the rest stay in Forge UI`() {
        val (hmi, rest) = ForgeComponents.ALL.partition { it.descriptor.paletteCategory() == "Forge HMI" }
        assertThat(hmi.map { it.id }).containsExactly(
            "forge.ui.device-tile", "forge.ui.device-symbol", "forge.ui.status-chip", "forge.ui.alarm-mark",
            "forge.ui.value-readout", "forge.ui.status-indicator", "forge.ui.instrument-bubble",
        )
        assertThat(rest.map { it.descriptor.paletteCategory() }.toSet()).containsExactly("Forge UI")
        assertThat(hmi.filter { it.events.map { e -> e.name } == listOf("onClick") }.map { it.id })
            .containsExactly("forge.ui.device-tile", "forge.ui.instrument-bubble")
    }
}
