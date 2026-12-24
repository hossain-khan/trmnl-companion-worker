# frozen_string_literal: true

require 'fileutils'
require 'json'

# Visual & headless-browser tests for TRMNL Companion 3P Plugin.
# Run with: npm run test:visual
# Save screenshots for tests/LAYOUT_TESTS.md: SAVE_LAYOUT_IMAGES=1 ./bin/trmnlp test tests/plugin_spec.rb
# Docs: https://github.com/usetrmnl/trmnlp#third-party-plugins
RSpec.describe 'TRMNL Companion 3P Plugin' do
  MARKUP_URL = 'http://localhost:8787/markup'
  IMAGES_DIR = File.expand_path('images', __dir__)

  let(:scenarios) do
    fixture_path = File.expand_path('fixtures/markup-scenarios.json', __dir__)
    raise 'Run `npm run preview:fixtures` before `trmnlp test`.' unless File.exist?(fixture_path)

    JSON.parse(File.read(fixture_path))
  end

  def save_image(filename, screen)
    return unless ENV['SAVE_LAYOUT_IMAGES'] == '1'

    FileUtils.mkdir_p(IMAGES_DIR)
    File.binwrite(File.join(IMAGES_DIR, filename), screen.png_bytes)
  end

  def mock_for(scenario_id)
    bundle = scenarios.fetch(scenario_id)
    {
      MARKUP_URL => {
        json: bundle.merge('merge_variables' => {})
      }
    }
  end

  def wait_for_view(scenario_id, view)
    return nil if %w[empty sparse].include?(scenario_id) || view == 'quadrant'

    "document.querySelectorAll('.highcharts-container svg').length >= 1"
  end

  context 'all display modes across 4 layouts (OG 800x480)' do
    {
      'empty' => 'Pair',
      'health' => '8,420',
      'screen_time' => '2h 22m',
      'combined' => '8,420',
      'combined_screen_only' => '2h 22m',
      'combined_health_only' => '8,420',
      'sparse' => '11,250'
    }.each do |scenario_id, expected_text|
      %w[full half_horizontal half_vertical quadrant].each do |view|
        it "renders #{scenario_id} (#{view}) cleanly with ink and no problems" do
          opts = { view:, mocks: mock_for(scenario_id) }
          wait_expr = wait_for_view(scenario_id, view)
          if wait_expr
            opts[:wait_for] = wait_expr
            opts[:wait_for_timeout] = 15
          end
          screen = trmnl.render(**opts)
          save_image("#{scenario_id}-og_png-#{view}.png", screen)
          expect(screen.text.gsub(/\s+/, ' ')).to include(expected_text)
          expect(screen).to have_no_problems
          expect(screen).to have_no_leaked_text
          expect(screen).to have_ink
        end
      end
    end
  end

  context 'multi-device & dark-mode checks' do
    %w[og_png v2 frame].each do |device|
      %w[combined combined_screen_only combined_health_only health screen_time empty].each do |scenario_id|
        it "renders #{scenario_id} full view on #{device}" do
          render_opts = { view: 'full', device:, mocks: mock_for(scenario_id) }
          render_opts[:palette] = 'color-6a' if device == 'frame'
          wait_expr = wait_for_view(scenario_id, 'full')
          if wait_expr
            render_opts[:wait_for] = wait_expr
            render_opts[:wait_for_timeout] = 15
          end
          screen = trmnl.render(**render_opts)
          save_image("#{scenario_id}-#{device}-full.png", screen) unless device == 'og_png'
          expect(screen).to have_no_problems
          expect(screen).to have_ink
        end
      end
    end

    %w[combined combined_screen_only combined_health_only health screen_time].each do |scenario_id|
      it "renders #{scenario_id} cleanly in dark mode" do
        screen = trmnl.render(
          view: 'full',
          dark_mode: true,
          wait_for: wait_for_view(scenario_id, 'full'),
          wait_for_timeout: 15,
          mocks: mock_for(scenario_id)
        )
        save_image("#{scenario_id}-dark-full.png", screen)
        expect(screen).to have_no_problems
        expect(screen).to have_ink
      end
    end
  end
end
